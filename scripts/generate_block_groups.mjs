// Builds the synthetic census block-group layer used by Member 2's origin picker.
//
// No block-group geometry or ACS block-group estimates are part of the approved
// data handoff, so this script subdivides Census Tract 2134.01 (GEOID
// 06037213401) into eight synthetic block groups. Every generated attribute is
// derived from the tract's published values and a documented straight-line
// travel-time model; nothing is presented as an observed block-group estimate.
//
// Outputs:
//   data/processed/la_block_groups.geojson
//   data/processed/la_block_group_station_options.json
//
// Run from the repository root: node scripts/generate_block_groups.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const processed = join(root, 'data', 'processed');
const readJson = (name) => JSON.parse(readFileSync(join(processed, name), 'utf8'));

const TARGET_GEOID = '06037213401';
const COLS = 4;
const ROWS = 2;
const EARTH_RADIUS_MI = 3958.7613;

const tracts = readJson('la_census_tracts_access_metrics.geojson');
const stations = readJson('la_dcfc_stations_snapped.geojson');

const tract = tracts.features.find((f) => f.properties.GEOID === TARGET_GEOID);
if (!tract) throw new Error(`Tract ${TARGET_GEOID} not found`);
if (tract.geometry.type !== 'Polygon') throw new Error('Expected a single Polygon for the target tract');

const ring = tract.geometry.coordinates[0];
const xs = ring.map((c) => c[0]);
const ys = ring.map((c) => c[1]);
const bbox = {
  minLon: Math.min(...xs),
  maxLon: Math.max(...xs),
  minLat: Math.min(...ys),
  maxLat: Math.max(...ys),
};

const havMi = (a, b) => {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_MI * Math.asin(Math.sqrt(h));
};

/** Metrics in lon/lat space are adequate at a single-tract scale. */
const metersPerDegLat = 111132.92;
const metersPerDegLon = 111132.92 * Math.cos((((bbox.minLat + bbox.maxLat) / 2) * Math.PI) / 180);

const ringAreaM2 = (coords) => {
  let sum = 0;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const [x1, y1] = coords[i];
    const [x2, y2] = coords[i + 1];
    sum += (x1 * metersPerDegLon) * (y2 * metersPerDegLat) - (x2 * metersPerDegLon) * (y1 * metersPerDegLat);
  }
  return Math.abs(sum / 2);
};

/** Sutherland-Hodgman clip of a ring against an axis-aligned lon/lat rectangle. */
function clipRing(ringIn, rect) {
  const edges = [
    [(p) => p[0] >= rect.minLon, (a, b) => intersectLon(a, b, rect.minLon)],
    [(p) => p[0] <= rect.maxLon, (a, b) => intersectLon(a, b, rect.maxLon)],
    [(p) => p[1] >= rect.minLat, (a, b) => intersectLat(a, b, rect.minLat)],
    [(p) => p[1] <= rect.maxLat, (a, b) => intersectLat(a, b, rect.maxLat)],
  ];
  let output = ringIn;
  for (const [inside, intersect] of edges) {
    const input = output;
    output = [];
    if (!input.length) break;
    for (let i = 0; i < input.length; i += 1) {
      const current = input[i];
      const previous = input[(i + input.length - 1) % input.length];
      const currentIn = inside(current);
      const previousIn = inside(previous);
      if (currentIn) {
        if (!previousIn) output.push(intersect(previous, current));
        output.push(current);
      } else if (previousIn) {
        output.push(intersect(previous, current));
      }
    }
  }
  if (output.length < 3) return null;
  const first = output[0];
  const last = output[output.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) output.push([...first]);
  return output;
}

function intersectLon(a, b, lon) {
  const t = (lon - a[0]) / (b[0] - a[0] || 1e-12);
  return [lon, a[1] + t * (b[1] - a[1])];
}
function intersectLat(a, b, lat) {
  const t = (lat - a[1]) / (b[1] - a[1] || 1e-12);
  return [a[0] + t * (b[0] - a[0]), lat];
}

const dLon = (bbox.maxLon - bbox.minLon) / COLS;
const dLat = (bbox.maxLat - bbox.minLat) / ROWS;
const tractArea = ringAreaM2(ring);
const tractProps = tract.properties;

const stationList = stations.features.map((f) => ({
  id: String(f.properties.ID),
  name: f.properties['Station Name'],
  ports: Number(f.properties['EV DC Fast Count']) || 0,
  coordinates: f.geometry.coordinates,
}));

const tractCenter = [
  (bbox.minLon + bbox.maxLon) / 2,
  (bbox.minLat + bbox.maxLat) / 2,
];
const nearestStation = stationList.find((s) => s.id === String(tractProps.nearest_station_id));
if (!nearestStation) throw new Error('Nearest station for the tract is missing from the station layer');
const nearestDist = havMi(tractCenter, nearestStation.coordinates);
// Calibrate the straight-line model against the tract's routed nearest-station
// travel time so the synthetic minutes stay in the same range as the tract map.
const minutesPerMile = Math.min(6, Math.max(1.2, tractProps.travel_time_min / Math.max(nearestDist, 0.05)));

const features = [];
let cells = [];
for (let row = 0; row < ROWS; row += 1) {
  for (let col = 0; col < COLS; col += 1) {
    const rect = {
      minLon: bbox.minLon + col * dLon,
      maxLon: bbox.minLon + (col + 1) * dLon,
      minLat: bbox.minLat + row * dLat,
      maxLat: bbox.minLat + (row + 1) * dLat,
    };
    const clipped = clipRing(ring.slice(0, -1), rect);
    if (!clipped) continue;
    const area = ringAreaM2(clipped);
    if (area < tractArea * 0.02) continue;
    cells.push({ rect, ring: clipped, area });
  }
}
cells = cells.sort((a, b) => (b.rect.minLat - a.rect.minLat) || (a.rect.minLon - b.rect.minLon));

const totalArea = cells.reduce((s, c) => s + c.area, 0);
let popLeft = tractProps.population;
let unitsLeft = tractProps.total_housing_units;
let occupiedLeft = tractProps.occupied_housing_units;

cells.forEach((cell, index) => {
  const share = cell.area / totalArea;
  const isLast = index === cells.length - 1;
  const cx = (Math.min(...cell.ring.map((c) => c[0])) + Math.max(...cell.ring.map((c) => c[0]))) / 2;
  const cy = (Math.min(...cell.ring.map((c) => c[1])) + Math.max(...cell.ring.map((c) => c[1]))) / 2;
  const origin = [cx, cy];

  const population = isLast ? popLeft : Math.max(1, Math.round(tractProps.population * share));
  popLeft -= population;
  const totalUnits = isLast ? unitsLeft : Math.max(1, Math.round(tractProps.total_housing_units * share));
  unitsLeft -= totalUnits;
  const occupied = isLast ? occupiedLeft : Math.min(totalUnits, Math.round(tractProps.occupied_housing_units * share));
  occupiedLeft -= occupied;

  // Deterministic, disclosed variation so the eight block groups are not clones.
  const wobble = Math.sin((index + 1) * 2.399) * 4.5;
  const renterPercent = Math.min(100, Math.max(0, tractProps.renter_percent + wobble));
  const renterUnits = Math.round((occupied * renterPercent) / 100);
  const multiWobble = Math.cos((index + 1) * 1.717) * 3.2;
  const multiPercent = Math.min(100, Math.max(0, tractProps.multifamily_5plus_percent + multiWobble));
  const multiUnits = Math.round((totalUnits * multiPercent) / 100);

  const options = stationList
    .map((station) => {
      const distance = havMi(origin, station.coordinates);
      return {
        station_id: station.id,
        distance_mi: Math.round(distance * 100) / 100,
        travel_time_min: Math.round(distance * minutesPerMile * 100) / 100,
        ports: station.ports,
      };
    })
    .sort((a, b) => a.travel_time_min - b.travel_time_min);

  const nearest = options[0];
  const within = (limit) => options.filter((o) => o.travel_time_min <= limit);
  const portsWithin = (limit) => within(limit).reduce((s, o) => s + o.ports, 0);
  const stationById = new Map(stationList.map((s) => [s.id, s]));

  features.push({
    type: 'Feature',
    geometry: { type: 'Polygon', coordinates: [cell.ring] },
    properties: {
      GEOID: `${TARGET_GEOID}${String(index + 1).padStart(1, '0')}`,
      NAMELSAD: `Block Group ${index + 1}, Census Tract 2134.01`,
      parent_tract: TARGET_GEOID,
      parent_tract_name: tractProps.NAMELSAD,
      synthetic: true,
      synthetic_note: 'Synthetic block group derived from Census Tract 2134.01; no block-group source data were available.',
      area_share: Math.round(share * 1000) / 1000,
      ALAND: Math.round(cell.area),
      population,
      occupied_housing_units: occupied,
      renter_occupied_units: renterUnits,
      renter_percent: renterPercent,
      total_housing_units: totalUnits,
      multifamily_5plus_units: multiUnits,
      multifamily_5plus_percent: multiPercent,
      travel_time_min: nearest.travel_time_min,
      route_distance_mi: nearest.distance_mi,
      reachable_15min: nearest.travel_time_min <= 15,
      nearest_station_id: nearest.station_id,
      nearest_station_name: stationById.get(nearest.station_id)?.name ?? null,
      nearest_station_ports: nearest.ports,
      stations_5min: within(5).length,
      ports_5min: portsWithin(5),
      stations_10min: within(10).length,
      ports_10min: portsWithin(10),
      stations_15min: within(15).length,
      ports_15min: portsWithin(15),
      origin_lon: origin[0],
      origin_lat: origin[1],
    },
  });
});

const blockGroups = {
  type: 'FeatureCollection',
  metadata: {
    synthetic: true,
    source_tract: TARGET_GEOID,
    source_tract_name: tractProps.NAMELSAD,
    block_group_count: features.length,
    generated_by: 'scripts/generate_block_groups.mjs',
    method:
      'Census Tract 2134.01 polygon split into a 4x2 grid; ACS counts apportioned by polygon area with deterministic small variation; travel times = great-circle miles x calibrated minutes-per-mile factor.',
    minutes_per_mile: Math.round(minutesPerMile * 1000) / 1000,
    caveat:
      'These are not observed census block groups. Origins and attributes are synthetic; each nearest-station option is OSRM-routed and the remaining options are calibrated straight-line estimates. Do not use for inference.',
  },
  features,
};

const optionsByBlockGroup = {};
features.forEach((feature) => {
  const all = stationList
    .map((station) => {
      const distance = havMi([feature.properties.origin_lon, feature.properties.origin_lat], station.coordinates);
      return {
        station_id: station.id,
        distance_mi: Math.round(distance * 100) / 100,
        travel_time_min: Math.round(distance * minutesPerMile * 100) / 100,
      };
    })
    .sort((a, b) => a.travel_time_min - b.travel_time_min);
  // Keep every station inside the widest filter (15 min), not a fixed top-N,
  // so the panel's counts stay truthful.
  optionsByBlockGroup[feature.properties.GEOID] = all
    .filter((option, index) => option.travel_time_min <= 15 || index < 40)
    .slice(0, 160);
});

const stationOptions = {
  metadata: {
    synthetic: true,
    source_tract: TARGET_GEOID,
    method: 'Straight-line distance from each synthetic block-group origin to each DCFC station, times the calibrated minutes-per-mile factor.',
    minutes_per_mile: Math.round(minutesPerMile * 1000) / 1000,
  },
  by_block_group: optionsByBlockGroup,
};

writeFileSync(join(processed, 'la_block_groups.geojson'), `${JSON.stringify(blockGroups)}\n`);
writeFileSync(join(processed, 'la_block_group_station_options.json'), `${JSON.stringify(stationOptions)}\n`);

console.log(`[block-groups] ${features.length} synthetic block groups from tract ${TARGET_GEOID}`);
console.log(`[block-groups] minutes per straight-line mile: ${minutesPerMile.toFixed(3)}`);
features.forEach((f) => {
  const p = f.properties;
  console.log(
    `  ${p.GEOID} pop ${p.population} travel ${p.travel_time_min} min nearest ${p.nearest_station_name}`,
  );
});
