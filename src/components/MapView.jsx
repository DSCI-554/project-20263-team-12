import { useEffect, useMemo, useRef, useState } from 'react';
import DeckGL from '@deck.gl/react';
import { GeoJsonLayer, PathLayer, ScatterplotLayer } from '@deck.gl/layers';
import Map from 'react-map-gl/maplibre';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

maplibregl.setWorkerUrl(maplibreWorkerUrl);
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  colorForValue,
  fmtInt,
  fmtMi,
  fmtMin,
  fmtPct,
  formatValue,
} from '../lib/metrics';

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

function tractCenter(feature) {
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
      <tr><td>Stations ≤ 5 / 15 min</td><td class="num">${fmtInt(p.stations_5min)} / ${fmtInt(p.stations_15min)}</td></tr>
      <tr><td>Ports ≤ 5 / 15 min</td><td class="num">${fmtInt(p.ports_5min)} / ${fmtInt(p.ports_15min)}</td></tr>
    </table>
    <div class="cr-tip-foot">${p.nearest_station_name ?? 'No station'}</div>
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
      <tr><td>DC fast ports</td><td class="num">${fmtInt(p['EV DC Fast Count'])}</td></tr>
      <tr><td>Network</td><td class="num">${p['EV Network'] ?? '—'}</td></tr>
      <tr><td>Connectors</td><td class="num">${p['EV Connector Types'] ?? '—'}</td></tr>
      <tr><td>Access hours</td><td class="num">${p['Access Days Time'] ?? '24/7 or not reported'}</td></tr>
    </table>
    <div class="cr-tip-foot">Click to highlight this station's 15-minute catchment</div>
  `;
}

export default function MapView({
  data,
  metric,
  showChoropleth,
  showStations,
  showRoutes,
  showAllRoutes,
  showCatchment,
  selectedGEOID,
  selectedStationId,
  brushGeoids,
  onSelectTract,
  onSelectStation,
  onClearSelection,
}) {
  const [viewState, setViewState] = useState(INITIAL_VIEW_STATE);
  const deckRef = useRef(null);
  const containerRef = useRef(null);
  const pointerStart = useRef(null);
  const animRef = useRef(null);
  const viewRef = useRef(INITIAL_VIEW_STATE);
  const zoom = viewState.zoom ?? INITIAL_VIEW_STATE.zoom;

  useEffect(() => {
    viewRef.current = viewState;
  }, [viewState]);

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

  // A selected route is only a few pixels long at citywide zoom, so fly to it.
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
  const catchmentSet = catchment?.tractSet ?? null;
  const hasCatchment = Boolean(showCatchment && catchmentSet && catchmentSet.size > 0);
  const hasBrush = brushGeoids && brushGeoids.size > 0;

  const catchmentFeatures = useMemo(() => {
    if (!catchmentSet || catchmentSet.size === 0) return null;
    return {
      type: 'FeatureCollection',
      features: data.tracts.features.filter((f) => catchmentSet.has(String(f.properties.GEOID))),
    };
  }, [catchmentSet, data.tracts]);

  const selectedRoute = selectedGEOID ? data.routesByGeoid.get(String(selectedGEOID)) : null;
  const selectedTract = selectedGEOID ? data.tractByGeoid.get(String(selectedGEOID)) : null;
  const selectedStation = selectedStationId ? data.stationById.get(String(selectedStationId)) : null;

  const layers = [];

  if (showChoropleth) {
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
          getLineColor: [selectedStationId],
        },
      }),
    );
  } else {
    // Choropleth off: keep an interactive, neutral tract layer so click selection still works.
    layers.push(
      new GeoJsonLayer({
        id: 'tracts',
        data: data.tracts,
        pickable: true,
        stroked: true,
        filled: false,
        getLineColor: [148, 163, 184, 90],
        lineWidthMinPixels: 0.3,
      }),
    );
  }

  if (showCatchment && catchmentFeatures) {
    layers.push(
      new GeoJsonLayer({
        id: 'catchment-fill',
        data: catchmentFeatures,
        pickable: false,
        stroked: false,
        filled: true,
        getFillColor: [251, 191, 36, 60],
      }),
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
        getFillColor: [244, 114, 182, 235],
        getLineColor: [24, 24, 32, 220],
        getLineWidth: 0.8,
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

  if (selectedTract && showChoropleth) {
    layers.push(
      new ScatterplotLayer({
        id: 'selected-origin',
        data: [{ position: tractCenter(selectedTract) }],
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
    if (layer?.id === 'stations') return { html: stationTooltip(object), style };
    if (layer?.id === 'tracts') return { html: tractTooltip(object, metric), style };
    return null;
  };

  const handleClick = (info) => {
    if (info?.layer?.id === 'stations' && info.object) {
      onSelectStation(String(info.object.properties.ID));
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
    if (event.target?.closest?.('button')) return;
    pointerStart.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event) => {
    if (event.target?.closest?.('button')) return;
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const info = deckRef.current?.pickObject({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      radius: 7,
      layerIds: ['stations', 'tracts'],
    });
    handleClick(info);
  };

  return (
    <div
      className="map-canvas"
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      <Map
        {...viewState}
        mapLib={maplibregl}
        mapStyle={BASEMAP}
        interactive={false}
        attributionControl={false}
        reuseMaps
        style={{ position: 'absolute', inset: 0 }}
      />
      <DeckGL
        ref={deckRef}
        viewState={viewState}
        onViewStateChange={(e) => setViewState(e.viewState)}
        controller={{ dragRotate: false, touchRotate: false }}
        layers={layers}
        getTooltip={getTooltip}
        style={{ position: 'absolute', inset: 0 }}
      />
      <div className="map-attribution">
        Basemap © CARTO, OpenStreetMap contributors · Routing © OpenStreetMap contributors · Stations AFDC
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
          −
        </button>
        <button
          type="button"
          className="btn btn-sm btn-dark"
          onClick={() => {
            if (animRef.current) cancelAnimationFrame(animRef.current);
            setViewState({ ...INITIAL_VIEW_STATE });
          }}
          aria-label="Reset map view"
          title="Reset map view"
        >
          ⤢
        </button>
      </div>
    </div>
  );
}
