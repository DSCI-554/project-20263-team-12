// Routes the five nearest DCFC stations from every synthetic block group and
// writes real road geometries for the map.
//
// The browser cannot route on demand, so this script calls the public OSRM demo
// server once per origin/station pair and stores the result. It also upgrades the
// top five entries in la_block_group_station_options.json from the straight-line
// estimate to the routed OSRM duration, so the nearby panel and the map agree.
//
// Outputs:
//   data/processed/la_block_group_routes.geojson
//   data/processed/la_block_group_station_options.json (top five updated)
//
// Run from the repository root: node scripts/compute_block_group_routes.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const processed = join(root, 'data', 'processed');
const readJson = (name) => JSON.parse(readFileSync(join(processed, name), 'utf8'));

const OSRM = 'https://router.project-osrm.org/route/v1/driving';
const NEAREST_COUNT = 5;
const CANDIDATE_COUNT = 12;
const PAUSE_MS = 350;

const blockGroups = readJson('la_block_groups.geojson');
const optionsDoc = readJson('la_block_group_station_options.json');
const stations = readJson('la_dcfc_stations_snapped.geojson');

const stationById = new Map(
  stations.features.map((f) => [String(f.properties.ID), f]),
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function routeOnce(from, to) {
  const url = `${OSRM}/${from[0].toFixed(6)},${from[1].toFixed(6)};${to[0].toFixed(6)},${to[1].toFixed(6)}`
    + '?overview=full&geometries=geojson&alternatives=false&steps=false';
  const response = await fetch(url, { headers: { 'User-Agent': 'ChargeReach-LA/1.0 (course project)' } });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OSRM HTTP ${response.status}: ${body.slice(0, 120)}`);
  }
  const json = await response.json();
  if (json.code !== 'Ok' || !json.routes?.length) throw new Error(`OSRM code ${json.code}`);
  return json.routes[0];
}

async function routeWithRetry(from, to, attempts = 4) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await routeOnce(from, to);
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(PAUSE_MS * attempt * 3);
    }
  }
  throw lastError;
}

const features = [];
let routed = 0;
let failed = 0;

for (const blockGroup of blockGroups.features) {
  const props = blockGroup.properties;
  const origin = [props.origin_lon, props.origin_lat];
  const options = optionsDoc.by_block_group[props.GEOID] ?? [];
  const nearest = options.slice(0, CANDIDATE_COUNT);
  const routedCandidates = [];

  for (let index = 0; index < nearest.length; index += 1) {
    const option = nearest[index];
    const station = stationById.get(String(option.station_id));
    if (!station) continue;
    try {
      const route = await routeWithRetry(origin, station.geometry.coordinates);
      routedCandidates.push({ option, station, route, straightMi: option.distance_mi });
      console.log(
        `[routes] candidate ${props.GEOID} -> ${option.station_id} ${station.properties['Station Name']}`
        + ` ${(route.duration / 60).toFixed(2)} min`,
      );
    } catch (error) {
      failed += 1;
      console.warn(`[routes] failed ${props.GEOID} -> ${option.station_id}: ${error.message}`);
    }
    await sleep(PAUSE_MS);
  }

  // Keep the five fastest by routed time among the straight-line shortlist.
  routedCandidates.sort((a, b) => a.route.duration - b.route.duration);
  const keep = routedCandidates.slice(0, NEAREST_COUNT);
  const keepIds = new Set(keep.map(({ option }) => String(option.station_id)));

  // Downtown arterials are slower than the initial tract-calibrated factor. Use
  // this block group's routed pairs to recalibrate every remaining estimate so
  // the panel does not put optimistic estimates ahead of routed options.
  const ratios = routedCandidates
    .map(({ route, straightMi }) => (route.duration / 60) / Math.max(straightMi, 0.05))
    .filter((value) => Number.isFinite(value) && value > 0)
    .sort((a, b) => a - b);
  const factor = ratios.length
    ? ratios[Math.floor(ratios.length / 2)]
    : optionsDoc.metadata?.minutes_per_mile ?? 2.277;

  const candidateIds = new Set(routedCandidates.map(({ option }) => String(option.station_id)));

  // Every routed candidate keeps its measured OSRM time, so the panel's nearest
  // ordering cannot be undercut by an optimistic estimate; only the five kept
  // paths carry the "routed" badge and are drawn on the map.
  routedCandidates.forEach(({ option, route }) => {
    option.travel_time_min = Math.round((route.duration / 60) * 100) / 100;
    option.distance_mi = Math.round((route.distance / 1609.344) * 100) / 100;
    if (!keepIds.has(String(option.station_id))) delete option.routed;
  });

  options.forEach((option) => {
    if (!candidateIds.has(String(option.station_id))) {
      delete option.routed;
      option.travel_time_min = Math.round(option.distance_mi * factor * 100) / 100;
    }
  });

  keep.forEach(({ option, station, route }, index) => {
    const duration = route.duration / 60;
    const distance = route.distance / 1609.344;
    const rank = index + 1;
    features.push({
      type: 'Feature',
      geometry: route.geometry,
      properties: {
        block_group: props.GEOID,
        block_group_name: props.NAMELSAD,
        station_id: String(option.station_id),
        station_name: station.properties['Station Name'],
        rank,
        travel_time_min: Math.round(duration * 100) / 100,
        distance_mi: Math.round(distance * 100) / 100,
        ports: Number(station.properties['EV DC Fast Count']) || 0,
        network: station.properties['EV Network'] ?? null,
        synthetic_origin: true,
        routed: true,
        provider: 'OSRM demo server (car profile)',
      },
    });
    option.travel_time_min = Math.round(duration * 100) / 100;
    option.distance_mi = Math.round(distance * 100) / 100;
    option.routed = true;
    routed += 1;
    console.log(
      `[routes] ${props.GEOID} -> ${option.station_id} ${station.properties['Station Name']}`
      + ` ${duration.toFixed(2)} min / ${distance.toFixed(2)} mi`,
    );
  });

  // Refresh the block-group layer from the routed/calibrated option times so the
  // choropleth, detail panel and route tooltip tell the same story.
  const sorted = [...options].sort((a, b) => a.travel_time_min - b.travel_time_min);
  const nearestOption = sorted[0];
  if (nearestOption) {
    const station = stationById.get(String(nearestOption.station_id));    const within = (limit) => sorted.filter((option) => option.travel_time_min <= limit);
    const portsWithin = (limit) => within(limit)
      .reduce((sum, option) => sum + (Number(stationById.get(String(option.station_id))?.properties['EV DC Fast Count']) || 0), 0);
    props.travel_time_min = nearestOption.travel_time_min;
    props.route_distance_mi = nearestOption.distance_mi;
    props.nearest_station_id = String(nearestOption.station_id);
    props.nearest_station_name = station?.properties['Station Name'] ?? null;
    props.nearest_station_ports = Number(station?.properties['EV DC Fast Count']) || 0;
    props.stations_5min = within(5).length;
    props.ports_5min = portsWithin(5);
    props.stations_10min = within(10).length;
    props.ports_10min = portsWithin(10);
    props.stations_15min = within(15).length;
    props.ports_15min = portsWithin(15);
    props.straight_line_factor_min_per_mile = Math.round(factor * 1000) / 1000;
    props.travel_time_source = 'Nearest option OSRM-routed; other options calibrated straight-line estimates';
  }
}

// Keep the option list sorted by the routed time where it was upgraded.
Object.keys(optionsDoc.by_block_group).forEach((geoid) => {
  optionsDoc.by_block_group[geoid].sort((a, b) => a.travel_time_min - b.travel_time_min);
});

optionsDoc.metadata = {
  ...optionsDoc.metadata,
  top5_routed: true,
  routing_provider: 'OSRM demo server (car profile)',
  routing_date: new Date().toISOString().slice(0, 10),
  note:
    'The five nearest stations per block group use routed OSRM drive times; all remaining options keep the straight-line estimate.',
};

// Rank each block group's five paths by routed time, not by the straight-line
// shortlist order, so the tooltip and the panel agree.
const byBlockGroup = new Map();
features.forEach((feature) => {
  const key = feature.properties.block_group;
  if (!byBlockGroup.has(key)) byBlockGroup.set(key, []);
  byBlockGroup.get(key).push(feature);
});
byBlockGroup.forEach((list) => {
  list.sort((a, b) => a.properties.travel_time_min - b.properties.travel_time_min);
  list.forEach((feature, index) => {
    feature.properties.rank = index + 1;
  });
});
features.sort((a, b) => a.properties.block_group.localeCompare(b.properties.block_group)
  || a.properties.rank - b.properties.rank);

const collection = {
  type: 'FeatureCollection',
  metadata: {
    synthetic_origin: true,
    provider: 'OSRM demo server (car profile)',
    generated_by: 'scripts/compute_block_group_routes.mjs',
    routes: features.length,
    note:
      'Real road geometries from each synthetic block-group origin to its five nearest DCFC stations. Origins are synthetic; durations are free-flow estimates without traffic, queues or outages.',
  },
  features,
};

blockGroups.metadata = {
  ...blockGroups.metadata,
  travel_time_model:
    'Nearest option OSRM-routed; remaining options recalibrated straight-line estimates per block group.',
  routed_paths: features.length,
  routing_provider: 'OSRM demo server (car profile)',
};

writeFileSync(join(processed, 'la_block_group_routes.geojson'), `${JSON.stringify(collection)}\n`);
writeFileSync(join(processed, 'la_block_group_station_options.json'), `${JSON.stringify(optionsDoc)}\n`);
writeFileSync(join(processed, 'la_block_groups.geojson'), `${JSON.stringify(blockGroups)}\n`);

console.log(`[routes] ${routed} routed, ${failed} failed, ${features.length} geometries written`);
if (failed) process.exitCode = 1;
