import { useEffect, useMemo, useRef, useState } from 'react';
import DeckGL from '@deck.gl/react';
import { WebMercatorViewport } from '@deck.gl/core';
import { GeoJsonLayer, PathLayer, ScatterplotLayer } from '@deck.gl/layers';
import Map from 'react-map-gl/maplibre';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

maplibregl.setWorkerUrl(maplibreWorkerUrl);
import 'maplibre-gl/dist/maplibre-gl.css';
import Legend from './Legend';
import {
  colorForValue,
  fmtInt,
  fmtMi,
  fmtMin,
  fmtPct,
  formatValue,
} from '../lib/metrics';
import { displayPrice, hoursText } from '../lib/stations';
import { BUILDING_MIN_ZOOM, BUILDING_TYPES, loadBuildingChunk } from '../lib/buildings';

const BASEMAP = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

const INITIAL_VIEW_STATE = {
  longitude: -118.33,
  latitude: 34.02,
  zoom: 9.7,
  pitch: 0,
  bearing: 0,
  minZoom: 8,
  maxZoom: 17,
};

const DIM_RGBA = [70, 76, 88, 45];
// Stations are lime so they stay distinct from every bivariate class, including for colour-blind viewers.
const STATION_RGB = [163, 230, 53];
const ROAD_COLORS = {
  freeway: [239, 68, 68, 255],
  major: [249, 115, 22, 255],
  local: [56, 189, 248, 255],
};

function routeSegments(feature) {
  if (!feature?.properties?.road_segments) return [];
  const coordinates = feature.geometry.coordinates;
  return feature.properties.road_segments
    .map(([roadClass, startIndex, endIndex, distanceM, roadRef, roadName]) => ({
      road_class: roadClass,
      start_index: startIndex,
      end_index: endIndex,
      distance_m: distanceM,
      road_ref: roadRef,
      road_name: roadName,
      path: coordinates.slice(startIndex, endIndex + 1),
      route: feature.properties,
    }))
    .filter((segment) => segment.path.length > 1);
}

function routeSummary(feature) {
  const segments = routeSegments(feature).map((segment) => ({
    ...segment,
    label: segment.road_class === 'local'
      ? 'Local streets'
      : segment.road_ref || segment.road_name || (segment.road_class === 'freeway' ? 'Freeway' : 'Major road'),
  }));
  const merged = [];
  segments.forEach((segment) => {
    const previous = merged.at(-1);
    if (previous && previous.road_class === segment.road_class && previous.label === segment.label) {
      previous.distance_m += segment.distance_m;
    } else {
      merged.push({ ...segment });
    }
  });
  if (merged.length <= 6) return { steps: merged, omitted: 0 };
  const middleIndexes = merged.slice(1, -1)
    .map((segment, offset) => {
      const named = Boolean(segment.road_ref || segment.road_name);
      const priority = segment.road_class === 'freeway' && named
        ? 3
        : segment.road_class === 'major' && named ? 2 : segment.road_class === 'freeway' ? 1 : 0;
      return { index: offset + 1, priority, distance: segment.distance_m };
    })
    .sort((a, b) => b.priority - a.priority || b.distance - a.distance)
    .slice(0, 4)
    .map((entry) => entry.index)
    .sort((a, b) => a - b);
  const selectedIndexes = [0, ...middleIndexes, merged.length - 1];
  return {
    steps: selectedIndexes.map((index) => merged[index]),
    omitted: merged.length - selectedIndexes.length,
  };
}

function featureCenter(feature) {
  const ring = feature.geometry.type === 'Polygon'
    ? feature.geometry.coordinates[0]
    : feature.geometry.coordinates[0][0];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  ring.forEach(([x, y]) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  });
  return [(minX + maxX) / 2, (minY + maxY) / 2];
}

function boundsOf(features) {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  features.forEach((feature) => {
    const walk = (coords) => {
      if (typeof coords[0] === 'number') {
        minLon = Math.min(minLon, coords[0]);
        maxLon = Math.max(maxLon, coords[0]);
        minLat = Math.min(minLat, coords[1]);
        maxLat = Math.max(maxLat, coords[1]);
      } else {
        coords.forEach(walk);
      }
    };
    walk(feature.geometry.coordinates);
  });
  return (
    Number.isFinite(minLon) ? { minLon, minLat, maxLon, maxLat } : null
  );
}

function fitBoundsFor(data) {
  return boundsOf(data.blockGroups?.features ?? []);
}

function zoomForBounds(bounds, width, height) {
  const midLat = (((bounds.minLat + bounds.maxLat) / 2) * Math.PI) / 180;
  const metersPerDegreeLon = 111320 * Math.cos(midLat);
  const dx = Math.max((bounds.maxLon - bounds.minLon) * metersPerDegreeLon, 200);
  const dy = Math.max((bounds.maxLat - bounds.minLat) * 111132, 200);
  const zx = Math.log2((156543.03392 * Math.cos(midLat) * width * 0.82) / dx);
  const zy = Math.log2((156543.03392 * Math.cos(midLat) * height * 0.82) / dy);
  return Math.max(11, Math.min(16, Math.min(zx, zy)));
}

function tractTooltip(feature, metric) {
  const p = feature.properties;
  const metricRow = `<tr><td>${metric.shortLabel}</td><td class="num">${formatValue(metric, p[metric.id])}</td></tr>`;
  return `
    <div class="cr-tip-head">
      <span class="cr-swatch" style="background: rgb(${colorForValue(metric, p[metric.id], 255)
        .slice(0, 3)
        .join(',')})"></span>
      <div>
        <div class="cr-tip-title">${p.NAMELSAD}</div>
        <div class="cr-tip-sub">GEOID ${p.GEOID}</div>
      </div>
    </div>
    <table class="cr-tip-table">
      ${metricRow}
      <tr><td>Population</td><td class="num">${fmtInt(p.population)}</td></tr>
      <tr><td>Renter share</td><td class="num">${fmtPct(p.renter_percent)}</td></tr>
      <tr><td>Multifamily 5+ share</td><td class="num">${fmtPct(p.multifamily_5plus_percent)}</td></tr>
      <tr class="cr-sep"><td>Nearest station</td><td class="num">${fmtMin(p.travel_time_min)}</td></tr>
      <tr><td>Route distance</td><td class="num">${fmtMi(p.route_distance_mi)}</td></tr>
      <tr><td>Stations &le;5 / 15 min</td><td class="num">${fmtInt(p.stations_5min)} / ${fmtInt(p.stations_15min)}</td></tr>
      <tr><td>Ports &le;5 / 15 min</td><td class="num">${fmtInt(p.ports_5min)} / ${fmtInt(p.ports_15min)}</td></tr>
    </table>
    <div class="cr-tip-foot">${p.nearest_station_name ?? 'No station'}</div>
  `;
}

function blockGroupTooltip(feature, metric) {
  const p = feature.properties;
  const metricRow = `<tr><td>${metric.shortLabel}</td><td class="num">${formatValue(metric, p[metric.id])}</td></tr>`;
  const primaryRows = metric.id === 'need_supply_class'
    ? `<tr><td>Renter households</td><td class="num">${fmtInt(p.renter_occupied_units)}</td></tr>
       <tr><td>Shared supply</td><td class="num">${Number(p.shared_supply_ports_per_1k_renter_hh).toFixed(2)} / 1k renter HH</td></tr>
       <tr><td>Priority gap</td><td class="num">${p.priority_gap ? 'High need / low supply' : 'No'}</td></tr>`
    : '';
  return `
    <div class="cr-tip-head">
      <span class="cr-swatch" style="background: rgb(${colorForValue(metric, p[metric.id], 255)
        .slice(0, 3)
        .join(',')})"></span>
      <div>
        <div class="cr-tip-title">${p.location_label ?? p.NAMELSAD}</div>
        <div class="cr-tip-sub">${p.block_group_label ?? p.NAMELSAD}</div>
        <div class="cr-tip-sub">GEOID ${p.GEOID} &middot; population-informed origin</div>
      </div>
    </div>
    <table class="cr-tip-table">
      ${metricRow}
      ${primaryRows}
      <tr><td>Population</td><td class="num">${fmtInt(p.population)}</td></tr>
      <tr><td>Renter share</td><td class="num">${fmtPct(p.renter_percent)}</td></tr>
      <tr><td>Multifamily 5+ share</td><td class="num">${fmtPct(p.multifamily_5plus_percent)}</td></tr>
      <tr class="cr-sep"><td>Nearest station</td><td class="num">${fmtMin(p.travel_time_min)}</td></tr>
      <tr><td>Route distance</td><td class="num">${fmtMi(p.route_distance_mi)}</td></tr>
      <tr><td>Stations &le;5 / 15 min</td><td class="num">${fmtInt(p.stations_5min)} / ${fmtInt(p.stations_15min)}</td></tr>
      <tr><td>Ports &le;5 / 15 min</td><td class="num">${fmtInt(p.ports_5min)} / ${fmtInt(p.ports_15min)}</td></tr>
    </table>
    <div class="cr-tip-foot">Click to list nearby DCFC options</div>
  `;
}

function stationTooltip(feature) {
  const p = feature.properties;
  return `
    <div class="cr-tip-head">
      <span class="cr-swatch cr-swatch-station"></span>
      <div>
        <div class="cr-tip-title">${p['Station Name']}</div>
        <div class="cr-tip-sub">${p['Street Address'] ?? ''}${p.City ? `, ${p.City}` : ''}</div>
      </div>
    </div>
    <table class="cr-tip-table">
      <tr><td>Reported DC fast ports</td><td class="num">${fmtInt(p['EV DC Fast Count'])}</td></tr>
      <tr><td>Network</td><td class="num">${p['EV Network'] ?? 'Not reported'}</td></tr>
      <tr><td>Connectors</td><td class="num">${p['EV Connector Types'] ?? 'Not reported'}</td></tr>
      <tr><td>Access hours</td><td class="num">${hoursText(feature)}</td></tr>
      <tr><td>Reported price</td><td class="num">${displayPrice(feature)}</td></tr>
    </table>
    <div class="cr-tip-foot">Click to highlight this station's 15-minute catchment</div>
  `;
}

function buildingTooltip(building, blockGroup) {
  const type = BUILDING_TYPES[building.type] ?? BUILDING_TYPES[3];
  const bg = blockGroup?.properties;
  return `
    <div class="cr-tip-title">${type.label} building</div>
    <div class="cr-tip-sub">OpenStreetMap residential building</div>
    ${bg ? `<div class="cr-tip-sub">${bg.location_label ?? ''}<br/>${bg.block_group_label ?? bg.NAMELSAD}</div>` : ''}
    <div class="cr-tip-foot">Click to use this home as the origin and list nearby DCFC options</div>
  `;
}

/** Tooltip for a routed block-group option. */
function routeTooltip(feature) {
  const p = feature.properties;
  return `
    <div class="cr-tip-head">
      <span class="cr-swatch cr-swatch-route"></span>
      <div>
        <div class="cr-tip-title">${p.station_name}</div>
        <div class="cr-tip-sub">${p.block_group_name} &middot; routed candidate</div>
      </div>
    </div>
    <table class="cr-tip-table">
      <tr><td>Estimated drive time</td><td class="num">${fmtMin(p.travel_time_min)}</td></tr>
      <tr><td>Route distance</td><td class="num">${fmtMi(p.distance_mi)}</td></tr>
      <tr><td>Reported DC fast ports</td><td class="num">${fmtInt(p.ports)}</td></tr>
      <tr><td>Network</td><td class="num">${p.network ?? 'Not reported'}</td></tr>
    </table>
    <div class="cr-tip-foot">Directed OSM car route from the block-group origin &middot; free-flow estimate</div>
  `;
}

function roadSegmentTooltip(segment) {
  const roadLabel = segment.road_class === 'freeway'
    ? 'Freeway'
    : segment.road_class === 'major' ? 'Major road' : 'Local street';
  const roadName = segment.road_ref || segment.road_name || 'Name not reported';
  return `
    <div class="cr-tip-head">
      <span class="cr-swatch" style="background: rgb(${ROAD_COLORS[segment.road_class].slice(0, 3).join(',')})"></span>
      <div>
        <div class="cr-tip-title">${roadLabel}</div>
        <div class="cr-tip-sub">${roadName}</div>
      </div>
    </div>
    <table class="cr-tip-table">
      <tr><td>Segment distance</td><td class="num">${fmtMi(segment.distance_m / 1609.344)}</td></tr>
      <tr><td>Destination</td><td class="num">${segment.route.station_name}</td></tr>
    </table>
  `;
}

export default function MapView({
  data,
  metric,
  showTracts,
  showBlockGroups,
  showStations,
  showRoutes,
  showAllRoutes,
  showCatchment,
  showBuildings,
  selectedBuilding,
  onSelectBuilding,
  legendCuts,
  selectedGEOID,
  selectedStationId,
  selectedBlockGroupId,
  candidateStationIds,
  blockGroupRoutes,
  brushGeoids,
  onSelectTract,
  onSelectBlockGroup,
  onSelectStation,
  onClearSelection,
}) {
  const [viewState, setViewState] = useState(() => {
    const bounds = fitBoundsFor(data);
    if (!bounds) return INITIAL_VIEW_STATE;
    return {
      ...INITIAL_VIEW_STATE,
      longitude: (bounds.minLon + bounds.maxLon) / 2,
      latitude: (bounds.minLat + bounds.maxLat) / 2,
      zoom: zoomForBounds(bounds, 900, 760),
    };
  });
  const [legendOpen, setLegendOpen] = useState(true);
  const [canvasReady, setCanvasReady] = useState(false);
  const deckRef = useRef(null);
  const containerRef = useRef(null);
  const pointerStart = useRef(null);
  const animRef = useRef(null);
  const viewRef = useRef(viewState);
  const zoom = viewState.zoom ?? INITIAL_VIEW_STATE.zoom;

  useEffect(() => {
    if (import.meta.env.DEV) window.__crDeck = deckRef.current;
  }, [canvasReady]);

  useEffect(() => {
    viewRef.current = viewState;
  }, [viewState]);

  // Residential buildings are split into ~4 km grid chunks and loaded only for the visible area
  // once the viewer zooms in, so the citywide view never downloads them.
  const [buildingChunks, setBuildingChunks] = useState(() => new globalThis.Map());
  const buildingIndex = data.buildings;
  const buildingsActive = Boolean(showBuildings && buildingIndex && zoom >= BUILDING_MIN_ZOOM);
  const visibleChunkKey = useMemo(() => {
    if (!buildingsActive) return '';
    const el = containerRef.current;
    const width = el?.clientWidth || 900;
    const height = el?.clientHeight || 700;
    const vp = new WebMercatorViewport({ ...viewState, width, height });
    const [[w, n], [e, s]] = [vp.unproject([0, 0]), vp.unproject([width, height])];
    const { cell_deg: cell, origin } = buildingIndex.metadata;
    const keys = [];
    for (const c of buildingIndex.chunks) {
      const x0 = origin[0] + c.gx * cell;
      const y0 = origin[1] + c.gy * cell;
      if (x0 <= e && x0 + cell >= w && y0 <= n && y0 + cell >= s) keys.push(c.file);
    }
    return keys.sort().join('|');
  }, [buildingsActive, viewState, buildingIndex]);

  useEffect(() => {
    if (!visibleChunkKey) return undefined;
    let alive = true;
    visibleChunkKey.split('|').forEach((file) => {
      if (buildingChunks.has(file)) return;
      loadBuildingChunk(file, data.blockGroups.features)
        .then((rows) => alive && setBuildingChunks((prev) => new globalThis.Map(prev).set(file, rows)))
        .catch(() => {});
    });
    return () => { alive = false; };
  }, [visibleChunkKey]);

  const visibleBuildings = useMemo(() => {
    if (!visibleChunkKey) return [];
    return visibleChunkKey.split('|').flatMap((file) => buildingChunks.get(file) ?? []);
  }, [visibleChunkKey, buildingChunks]);

  // MapLibre builds its transform from the container box. In a production build
  // the panel grid can still measure 0x0 on the first frame, which makes the
  // transform non-invertible, so only mount the map once the canvas has a size.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) setCanvasReady(true);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const animateTo = (target, duration = 700) => {
    const start = { ...viewRef.current };
    const t0 = performance.now();
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const step = (now) => {
      const k = Math.min(1, (now - t0) / duration);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      setViewState({
        ...start,
        longitude: start.longitude + (target.longitude - start.longitude) * e,
        latitude: start.latitude + (target.latitude - start.latitude) * e,
        zoom: start.zoom + (target.zoom - start.zoom) * e,
      });
      if (k < 1) animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
  };

  const blockGroupBounds = useMemo(
    () => fitBoundsFor(data),
    [data],
  );

  const fitBlockGroups = () => {
    const el = containerRef.current;
    if (!blockGroupBounds || !el || el.clientWidth === 0) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    animateTo({
      longitude: (blockGroupBounds.minLon + blockGroupBounds.maxLon) / 2,
      latitude: (blockGroupBounds.minLat + blockGroupBounds.maxLat) / 2,
      zoom: zoomForBounds(blockGroupBounds, w, h),
    });
  };

  // A selected tract route is only a few pixels long at citywide zoom, so fly to it.
  useEffect(() => {
    if (!selectedGEOID) return;
    const route = data.routesByGeoid.get(String(selectedGEOID));
    const tract = data.tractByGeoid.get(String(selectedGEOID));
    const coords = route?.geometry?.coordinates ?? tract?.geometry?.coordinates?.[0];
    if (!coords || coords.length < 2) return;

    let minLon = Infinity;
    let maxLon = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    coords.forEach(([lon, lat]) => {
      minLon = Math.min(minLon, lon);
      maxLon = Math.max(maxLon, lon);
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
    });

    const el = containerRef.current;
    const w = el?.clientWidth ?? 900;
    const h = el?.clientHeight ?? 700;
    const dLon = Math.max(maxLon - minLon, 1e-4);
    const dLat = Math.max(maxLat - minLat, 1e-4);
    const worldFromLon = (w * 0.55 * 360) / dLon;
    const worldFromLat = (h * 0.55 * 360) / (dLat * 1.45);
    const targetZoom = Math.max(11.2, Math.min(14, Math.log2(Math.min(worldFromLon, worldFromLat) / 256)));

    animateTo({
      longitude: (minLon + maxLon) / 2,
      latitude: (minLat + maxLat) / 2,
      zoom: targetZoom,
    });
  }, [selectedGEOID, data]);

  const catchment = selectedStationId ? data.catchmentByStation.get(String(selectedStationId)) : null;
  const catchmentSet = catchment?.blockGroupSet ?? null;
  const hasCatchment = Boolean(showCatchment && catchmentSet && catchmentSet.size > 0);
  const hasBrush = brushGeoids && brushGeoids.size > 0;

  const catchmentFeatures = useMemo(() => {
    if (!catchmentSet || catchmentSet.size === 0) return null;
    return {
      type: 'FeatureCollection',
      features: data.blockGroups.features.filter((f) => catchmentSet.has(String(f.properties.GEOID))),
    };
  }, [catchmentSet, data.blockGroups]);

  const selectedRoute = selectedGEOID ? data.routesByGeoid.get(String(selectedGEOID)) : null;
  const selectedTract = selectedGEOID ? data.tractByGeoid.get(String(selectedGEOID)) : null;
  const selectedStation = selectedStationId ? data.stationById.get(String(selectedStationId)) : null;
  const selectedBlockGroup = selectedBlockGroupId
    ? data.blockGroupByGeoid.get(String(selectedBlockGroupId))
    : null;
  const originPoint = selectedBlockGroup
    ? [selectedBlockGroup.properties.origin_lon, selectedBlockGroup.properties.origin_lat]
    : null;
  const routedOptions = selectedBlockGroupId ? blockGroupRoutes : [];
  const highlightedRoute = selectedStationId
    ? routedOptions.find((route) => String(route.properties.station_id) === String(selectedStationId))
    : null;
  const activeBlockGroupRoute = selectedStationId ? highlightedRoute ?? null : routedOptions[0] ?? null;
  const selectedRoadSegments = selectedStationId ? routeSegments(activeBlockGroupRoute) : [];

  // Keep the complete block-group route visible without zooming in so tightly
  // that either the residential origin or destination falls behind an overlay.
  useEffect(() => {
    if (!selectedBlockGroupId || !activeBlockGroupRoute) return;
    const coords = activeBlockGroupRoute.geometry?.coordinates;
    if (!coords || coords.length < 2) return;

    let minLon = Infinity;
    let maxLon = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    coords.forEach(([lon, lat]) => {
      minLon = Math.min(minLon, lon);
      maxLon = Math.max(maxLon, lon);
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
    });
    if (originPoint) {
      minLon = Math.min(minLon, originPoint[0]);
      maxLon = Math.max(maxLon, originPoint[0]);
      minLat = Math.min(minLat, originPoint[1]);
      maxLat = Math.max(maxLat, originPoint[1]);
    }

    const el = containerRef.current;
    const width = el?.clientWidth ?? 900;
    const height = el?.clientHeight ?? 700;
    const dLon = Math.max(maxLon - minLon, 1e-4);
    const dLat = Math.max(maxLat - minLat, 1e-4);
    const worldFromLon = (width * 0.42 * 360) / dLon;
    const worldFromLat = (height * 0.42 * 360) / (dLat * 1.45);
    const targetZoom = Math.max(10.2, Math.min(12.8, Math.log2(Math.min(worldFromLon, worldFromLat) / 256)));

    animateTo({
      longitude: (minLon + maxLon) / 2,
      latitude: (minLat + maxLat) / 2,
      zoom: targetZoom,
    });
  }, [selectedBlockGroupId, selectedStationId, activeBlockGroupRoute]);
  const selectedRouteSummary = selectedStationId && activeBlockGroupRoute
    ? routeSummary(activeBlockGroupRoute)
    : null;

  const layers = [];

  // Block groups are the primary analysis geography; the tract layer remains an
  // optional comparison layer for the pre-submission methodology.
  if (showTracts) {
    layers.push(
      new GeoJsonLayer({
        id: 'tracts',
        data: data.tracts,
        pickable: true,
        stroked: true,
        filled: true,
        autoHighlight: true,
        highlightColor: [255, 255, 255, 70],
        lineWidthMinPixels: 0.35,
        getLineColor: [10, 16, 26, 200],
        getFillColor: (f) => {
          const p = f.properties;
          if (hasCatchment && !catchmentSet.has(String(p.GEOID))) return DIM_RGBA;
          if (hasBrush && !brushGeoids.has(String(p.GEOID))) return DIM_RGBA;
          return colorForValue(metric, p[metric.id], 215);
        },
        updateTriggers: {
          getFillColor: [metric.id, selectedStationId, brushGeoids, showCatchment],
        },
      }),
    );
  } else {
    layers.push(
      new GeoJsonLayer({
        id: 'tracts',
        data: data.tracts,
        pickable: true,
        stroked: true,
        filled: false,
        getLineColor: [148, 163, 184, 70],
        lineWidthMinPixels: 0.3,
      }),
    );
  }

  if (showBlockGroups) {
    layers.push(
      new GeoJsonLayer({
        id: 'block-groups',
        data: data.blockGroups,
        pickable: true,
        stroked: true,
        filled: true,
        autoHighlight: true,
        highlightColor: [255, 255, 255, 90],
        lineWidthMinPixels: 0.6,
        getLineColor: (f) => {
          if (String(f.properties.GEOID) === String(selectedBlockGroupId)) return [251, 191, 36, 255];
          if (f.properties[metric.id] === null || f.properties[metric.id] === undefined) return [148, 163, 184, 200];
          return [12, 20, 34, 220];
        },
        getFillColor: (f) => {
          const p = f.properties;
          if (hasCatchment && !catchmentSet.has(String(p.GEOID))) return DIM_RGBA;
          if (hasBrush && !brushGeoids.has(String(p.GEOID))) return DIM_RGBA;
          return colorForValue(metric, p[metric.id], 225);
        },
        updateTriggers: {
          getFillColor: [metric.id, selectedStationId, showCatchment, brushGeoids],
          getLineColor: [selectedBlockGroupId, metric.id],
        },
      }),
    );
  }

  if (buildingsActive && visibleBuildings.length) {
    layers.push(
      new ScatterplotLayer({
        id: 'residential-buildings',
        data: visibleBuildings,
        pickable: true,
        autoHighlight: true,
        highlightColor: [251, 191, 36, 255],
        radiusUnits: 'meters',
        getPosition: (d) => d.position,
        getRadius: (d) => (d.type === 2 ? 9 : 5),
        radiusMinPixels: 1.2,
        radiusMaxPixels: 6,
        stroked: false,
        getFillColor: (d) => (d.type === 2 ? [248, 250, 252, 235] : [226, 232, 240, 150]),
      }),
    );
  }

  if (showCatchment && catchmentFeatures) {
    layers.push(
      new GeoJsonLayer({
        id: 'catchment-outline',
        data: catchmentFeatures,
        pickable: false,
        stroked: true,
        filled: false,
        getLineColor: [253, 224, 71, 235],
        lineWidthMinPixels: 1.6,
      }),
    );
  }

  // Show one real road path at a time: nearest by default, selected candidate after a list click.
  if (showRoutes && activeBlockGroupRoute) {
    const routeWidth = zoom >= 13 ? 4.5 : 3.5;
    layers.push(
      new PathLayer({
        id: 'block-group-routes-casing',
        data: [activeBlockGroupRoute],
        pickable: false,
        getPath: (f) => f.geometry.coordinates,
        getColor: [6, 16, 30, 220],
        getWidth: routeWidth + 4,
        widthUnits: 'pixels',
        widthMinPixels: routeWidth + 4,
      }),
      selectedStationId && selectedRoadSegments.length
        ? new PathLayer({
          id: 'block-group-route-segments',
          data: selectedRoadSegments,
          pickable: true,
          autoHighlight: true,
          highlightColor: [255, 255, 255, 235],
          getPath: (segment) => segment.path,
          getColor: (segment) => ROAD_COLORS[segment.road_class] ?? ROAD_COLORS.local,
          getWidth: routeWidth,
          widthUnits: 'pixels',
          widthMinPixels: routeWidth,
        })
        : new PathLayer({
          id: 'block-group-routes',
          data: [activeBlockGroupRoute],
          pickable: true,
          autoHighlight: true,
          highlightColor: [255, 255, 255, 235],
          getPath: (f) => f.geometry.coordinates,
          getColor: [56, 189, 248, 235],
          getWidth: routeWidth,
          widthUnits: 'pixels',
          widthMinPixels: routeWidth,
        }),
    );
  }

  if (showRoutes && showAllRoutes) {
    layers.push(
      new PathLayer({
        id: 'routes-all',
        data: data.routes.features,
        pickable: false,
        getPath: (f) => f.geometry.coordinates,
        getColor: [57, 255, 20, 80],
        getWidth: 1.2,
        widthUnits: 'pixels',
        widthMinPixels: 0.8,
        widthMaxPixels: 2.4,
      }),
    );
  }

  if (showRoutes && selectedRoute) {
    const pathWidth = zoom >= 11 ? 8 : 7;
    layers.push(
      new PathLayer({
        id: 'route-casing',
        data: [selectedRoute],
        pickable: false,
        getPath: (f) => f.geometry.coordinates,
        getColor: [8, 20, 34, 230],
        getWidth: pathWidth + 5,
        widthUnits: 'pixels',
        widthMinPixels: pathWidth + 5,
      }),
      new PathLayer({
        id: 'route-selected',
        data: [selectedRoute],
        pickable: false,
        getPath: (f) => f.geometry.coordinates,
        getColor: [255, 45, 45, 255],
        getWidth: pathWidth,
        widthUnits: 'pixels',
        widthMinPixels: pathWidth,
      }),
    );
  }

  layers.push(
    new GeoJsonLayer({
      id: 'city-boundary',
      data: data.boundary,
      pickable: false,
      stroked: true,
      filled: false,
      getLineColor: [226, 232, 240, 230],
      lineWidthMinPixels: 1.4,
    }),
  );

  if (showStations) {
    const sizeScale = zoom < 10 ? 0.85 : 1;
    layers.push(
      new ScatterplotLayer({
        id: 'stations',
        data: data.stations.features,
        pickable: true,
        autoHighlight: true,
        highlightColor: [255, 255, 255, 160],
        stroked: true,
        filled: true,
        radiusUnits: 'pixels',
        lineWidthUnits: 'pixels',
        getPosition: (f) => f.geometry.coordinates,
        getRadius: (f) => (4 + 1.9 * Math.sqrt(f.properties['EV DC Fast Count'] ?? 1)) * sizeScale,
        radiusMinPixels: 2.5,
        radiusMaxPixels: 18,
        getFillColor: [...STATION_RGB, 240],
        getLineColor: [24, 24, 32, 220],
        getLineWidth: 0.8,
      }),
    );
  }

  if (showStations && candidateStationIds && candidateStationIds.size > 0) {
    const candidates = data.stations.features.filter((f) =>
      candidateStationIds.has(String(f.properties.ID)));
    layers.push(
      new ScatterplotLayer({
        id: 'candidate-stations',
        data: candidates,
        pickable: false,
        stroked: true,
        filled: false,
        radiusUnits: 'pixels',
        lineWidthUnits: 'pixels',
        getPosition: (f) => f.geometry.coordinates,
        getRadius: 9,
        getLineColor: [56, 189, 248, 255],
        getLineWidth: 2,
      }),
    );
  }

  if (selectedStation) {
    layers.push(
      new ScatterplotLayer({
        id: 'selected-station',
        data: [selectedStation],
        pickable: false,
        stroked: true,
        filled: false,
        radiusUnits: 'pixels',
        lineWidthUnits: 'pixels',
        getPosition: (f) => f.geometry.coordinates,
        getRadius: 13,
        getLineColor: [253, 224, 71, 255],
        getLineWidth: 2.5,
      }),
    );
  }

  if (originPoint) {
    layers.push(
      new ScatterplotLayer({
        id: 'selected-origin',
        data: [{ position: originPoint }],
        pickable: false,
        stroked: true,
        filled: true,
        radiusUnits: 'pixels',
        lineWidthUnits: 'pixels',
        getPosition: (d) => d.position,
        getRadius: 7,
        getFillColor: [14, 165, 233, 255],
        getLineColor: [255, 255, 255, 255],
        getLineWidth: 2.5,
      }),
    );
  }

  if (selectedBuilding) {
    layers.push(
      new ScatterplotLayer({
        id: 'selected-building',
        data: [selectedBuilding],
        pickable: false,
        stroked: true,
        filled: true,
        radiusUnits: 'pixels',
        lineWidthUnits: 'pixels',
        getPosition: (d) => d.position,
        getRadius: 6,
        getFillColor: [251, 191, 36, 255],
        getLineColor: [12, 20, 34, 255],
        getLineWidth: 2,
      }),
    );
  }

  if (selectedTract && !selectedBlockGroup) {
    layers.push(
      new ScatterplotLayer({
        id: 'selected-tract-origin',
        data: [{ position: featureCenter(selectedTract) }],
        pickable: false,
        stroked: true,
        filled: true,
        radiusUnits: 'pixels',
        lineWidthUnits: 'pixels',
        getPosition: (d) => d.position,
        getRadius: 5,
        getFillColor: [255, 255, 255, 255],
        getLineColor: [14, 165, 233, 255],
        getLineWidth: 2,
      }),
    );
  }

  const getTooltip = ({ object, layer }) => {
    if (!object) return null;
    const style = {
      backgroundColor: 'rgba(9, 14, 26, 0.96)',
      border: '1px solid rgba(148, 163, 184, 0.35)',
      borderRadius: '10px',
      padding: '10px 12px',
      boxShadow: '0 12px 30px rgba(0,0,0,0.45)',
      color: '#e2e8f0',
      maxWidth: '320px',
      pointerEvents: 'none',
    };
    if (layer?.id === 'block-group-routes') return { html: routeTooltip(object), style };
    if (layer?.id === 'block-group-route-segments') return { html: roadSegmentTooltip(object), style };
    if (layer?.id === 'stations') return { html: stationTooltip(object), style };
    if (layer?.id === 'residential-buildings') {
      return { html: buildingTooltip(object, data.blockGroupByGeoid.get(object.geoid)), style };
    }
    if (layer?.id === 'block-groups') return { html: blockGroupTooltip(object, metric), style };
    if (layer?.id === 'tracts') return { html: tractTooltip(object, metric), style };
    return null;
  };

  const handleClick = (info) => {
    if (info?.layer?.id === 'stations' && info.object) {
      onSelectStation(String(info.object.properties.ID));
      return;
    }
    if (info?.layer?.id === 'residential-buildings' && info.object) {
      onSelectBuilding(info.object);
      return;
    }
    if (info?.layer?.id === 'block-groups' && info.object) {
      onSelectBlockGroup(String(info.object.properties.GEOID));
      return;
    }
    if (info?.layer?.id === 'tracts' && info.object) {
      onSelectTract(String(info.object.properties.GEOID));
      return;
    }
    if (!info?.layer) onClearSelection();
  };

  // deck.gl's own click callback is unreliable when DeckGL wraps a MapLibre canvas
  // (the canvas sits above the deck event root), so the pick is driven from the
  // container's pointer sequence with the public pickObject() ref API instead.
  const handlePointerDown = (event) => {
    if (event.target?.closest?.('button, .cr-map-legend, .map-zoombar')) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event) => {
    if (event.target?.closest?.('button, .cr-map-legend, .map-zoombar')) return;
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return;

    const rect = event.currentTarget.getBoundingClientRect();
    // Point layers are picked first so a click near a station or building is not swallowed by the
    // polygon underneath it (a polygon under the cursor is always the closest pick).
    const at = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    const pick = (layerIds, radius) => deckRef.current?.pickObject({ ...at, radius, layerIds });
    const info = pick(['stations'], 7) || pick(['residential-buildings'], 4) || pick(['block-groups', 'tracts'], 2);
    handleClick(info);
  };

  return (
    <div
      className="map-canvas"
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      {canvasReady ? (
        <Map
          {...viewState}
          mapLib={maplibregl}
          mapStyle={BASEMAP}
          interactive={false}
          attributionControl={false}
          reuseMaps
          style={{ position: 'absolute', inset: 0 }}
        />
      ) : null}
      {canvasReady ? (
        <DeckGL
          ref={deckRef}
          viewState={viewState}
          pickingRadius={3}
          onViewStateChange={(e) => setViewState(e.viewState)}
          controller={{ dragRotate: false, touchRotate: false }}
          layers={layers}
          getTooltip={getTooltip}
          style={{ position: 'absolute', inset: 0 }}
        />
      ) : null}

      <div className={`cr-map-legend${legendOpen ? '' : ' is-collapsed'}`}>
        <div className="cr-map-legend-head">
          <span>Legend</span>
          <button
            type="button"
            className="cr-legend-toggle"
            onClick={() => setLegendOpen((open) => !open)}
            aria-expanded={legendOpen}
            aria-label={legendOpen ? 'Collapse legend' : 'Expand legend'}
            title={legendOpen ? 'Collapse legend' : 'Expand legend'}
          >
            {legendOpen ? '-' : '+'}
          </button>
        </div>
        {legendOpen ? (
          <>
            <div className="cr-legend-in-map">
              <Legend metric={metric} cuts={legendCuts} />
            </div>
            <ul className="cr-legend-list cr-map-symbols">
              <li><span className="cr-sym cr-sym-origin" />Block-group route origin</li>
              {selectedBuilding ? <li><span className="cr-sym cr-sym-home" />Selected home (building)</li> : null}
              {showBuildings ? (
                buildingsActive ? (
                  <>
                    <li><span className="cr-sym cr-sym-bldg-multi" />Multi-unit residential building</li>
                    <li><span className="cr-sym cr-sym-bldg" />Other residential building</li>
                  </>
                ) : (
                  <li className="cr-legend-hint">Zoom in to see residential buildings</li>
                )
              ) : null}
              <li><span className="cr-sym cr-sym-candidate" />Candidate station (filtered list)</li>
              <li><span className="cr-sym cr-sym-route" />Routed path to {selectedStationId ? 'selected' : 'nearest'} station</li>
              {selectedStationId && activeBlockGroupRoute ? (
                <>
                  <li><span className="cr-sym cr-road-freeway" />Freeway</li>
                  <li><span className="cr-sym cr-road-major" />Major road</li>
                  <li><span className="cr-sym cr-road-local" />Local street</li>
                </>
              ) : null}
              <li><span className="cr-sym cr-sym-station" />DCFC station</li>
            </ul>
            {selectedRouteSummary ? (
              <div className="cr-route-summary">
                <div className="cr-route-summary-head">
                  <span>Selected route</span>
                  <strong>{fmtMin(activeBlockGroupRoute.properties.travel_time_min)} · {fmtMi(activeBlockGroupRoute.properties.distance_mi)}</strong>
                </div>
                <div className="cr-route-summary-destination">To {activeBlockGroupRoute.properties.station_name}</div>
                <ol className="cr-route-steps">
                  {selectedRouteSummary.steps.map((step, index) => (
                    <li key={`${step.road_class}-${step.label}-${index}`}>
                      <span className={`cr-route-step-line cr-road-${step.road_class}`} />
                      <span className="cr-route-step-name">{step.label}</span>
                      <span className="cr-route-step-distance">{fmtMi(step.distance_m / 1609.344)}</span>
                    </li>
                  ))}
                </ol>
                {selectedRouteSummary.omitted ? (
                  <div className="cr-route-summary-more">+ {selectedRouteSummary.omitted} short connecting segments</div>
                ) : null}
              </div>
            ) : null}
            <div className="cr-map-legend-note">
              {data.summary.blockGroups.toLocaleString()} populated City of Los Angeles block groups.{' '}
              {metric.id === 'need_supply_class'
                ? 'Colors combine renter-household share (potential need) with 2SFCA shared reachable DCFC supply.'
                : metric.id === 'travel_time_min'
                  ? 'Colors use network travel time from a population-informed origin.'
                  : 'Port counts are reported installed capacity, not live availability.'}
            </div>
          </>
        ) : null}
      </div>

      <div className="map-attribution">
        Basemap &copy; CARTO, OpenStreetMap contributors | Routing &copy; OpenStreetMap contributors | Stations AFDC
        (retrieved 2026-11-04)
      </div>
      <div className="map-zoombar">
        <button
          type="button"
          className="btn btn-sm btn-dark"
          onClick={() => setViewState((v) => ({ ...v, zoom: Math.min(17, (v.zoom ?? 9.7) + 0.8) }))}
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          className="btn btn-sm btn-dark"
          onClick={() => setViewState((v) => ({ ...v, zoom: Math.max(8, (v.zoom ?? 9.7) - 0.8) }))}
          aria-label="Zoom out"
        >
          -
        </button>
        <button
          type="button"
          className="btn btn-sm btn-dark"
          onClick={fitBlockGroups}
          aria-label="Fit block groups"
          title="Fit City of Los Angeles block groups"
        >
          {'\u25CE'}
        </button>
        <button
          type="button"
          className="btn btn-sm btn-dark"
          onClick={() => {
            if (animRef.current) cancelAnimationFrame(animRef.current);
            setViewState({ ...INITIAL_VIEW_STATE });
          }}
          aria-label="Reset map view"
          title="Reset map view (citywide)"
        >
          {'\u27F2'}
        </button>
      </div>
    </div>
  );
}

