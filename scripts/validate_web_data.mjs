// Checks that the web assets in public/data match Member 1's handoff targets.
// Usage: node scripts/validate_web_data.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data');
const read = (f) => JSON.parse(readFileSync(join(root, f), 'utf8'));

const tracts = read('la_census_tracts_access_metrics.geojson');
const stations = read('la_dcfc_stations_snapped.geojson');
const routes = read('la_tract_nearest_dcfc_routes.geojson');
const catchments = read('station_catchments_15min.json');
const blockGroups = read('la_block_groups.geojson');
const blockGroupOptions = read('la_block_group_station_options.json');
const blockGroupRoutes = read('la_block_group_routes.geojson');
const blockGroupRouteFeatures = Array.from(
  { length: blockGroupRoutes.metadata.shard_count },
  (_, shard) => read(`la_block_group_routes_${String(shard).padStart(2, '0')}.geojson`).features,
).flat();

const travel = tracts.features.map((f) => f.properties.travel_time_min).filter((v) => v != null);
const ports = tracts.features.map((f) => f.properties.ports_15min).filter((v) => v != null);
const sorted = (a) => [...a].sort((x, y) => x - y);
const median = (a) => {
  const v = sorted(a);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};
const max = (a) => Math.max(...a);
const min = (a) => Math.min(...a);

const catchmentsByStation = catchments.by_station ?? {};
const catchmentSizes = Object.values(catchmentsByStation).map((c) => (c.block_group_indices ?? []).length);
const empty = catchmentSizes.filter((n) => n === 0).length;
const reachableBlockGroups = blockGroups.features.filter((f) => f.properties.reachable_15min === true).length;

const checks = [
  ['Tract polygons', tracts.features.length, 1108],
  ['DCFC stations', stations.features.length, 404],
  ['Station block-group catchment entries', Object.keys(catchmentsByStation).length, 404],
  ['Stations with empty LA catchments', empty, 6],
  ['Minimum ports within 15 min', min(ports), 20],
  ['Median ports within 15 min', median(ports), 786.5],
  ['Maximum ports within 15 min', max(ports), 1596],
  ['Median nearest-station travel time', median(travel).toFixed(2), '2.21'],
  ['Maximum nearest-station travel time', max(travel).toFixed(2), '13.08'],
  ['Route geometries', routes.features.length, 1106],
  ['Real populated block groups', blockGroups.features.length, 2663],
  ['Block groups flagged synthetic', blockGroups.features.filter((f) => f.properties.synthetic === true).length, 0],
  ['Block-group option lists', Object.keys(blockGroupOptions.by_block_group).length, 2663],
  ['Block groups with parent tract', blockGroups.features.filter((f) => String(f.properties.parent_tract).length === 11).length, 2663],
  ['Block groups with readable location labels', blockGroups.features.filter((f) => String(f.properties.location_label ?? '').startsWith('Near ')).length, 2663],
  ['Block groups with formal geography labels', blockGroups.features.filter((f) => String(f.properties.block_group_label ?? '').includes('Census Tract')).length, 2663],
  ['Candidate block-group route geometries', blockGroupRouteFeatures.length, blockGroupRoutes.metadata.route_count],
  ['Reachable block groups with route geometry', new Set(blockGroupRouteFeatures.map((f) => f.properties.block_group)).size, reachableBlockGroups],
  ['Routed paths flagged as routed', blockGroupRouteFeatures.filter((f) => f.properties.routed === true).length, blockGroupRoutes.metadata.route_count],
];

let failed = 0;
for (const [label, actual, expected] of checks) {
  const ok = String(actual) === String(expected);
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: ${actual} (expected ${expected})`);
}

// Cross-file integrity: every route GEOID must exist in the tract layer, and every
// station ID referenced by a catchment must exist in the station layer.
const tractIds = new Set(tracts.features.map((f) => String(f.properties.GEOID)));
const stationIds = new Set(stations.features.map((f) => String(f.properties.ID)));
const orphanRoutes = routes.features.filter((f) => !tractIds.has(String(f.properties.GEOID))).length;
const orphanCatchments = Object.keys(catchmentsByStation).filter((id) => !stationIds.has(String(id))).length;
const blockGroupIds = new Set(blockGroups.features.map((f) => String(f.properties.GEOID)));
const orphanBgRoutes = blockGroupRouteFeatures.filter((f) => !blockGroupIds.has(String(f.properties.block_group))
  || !stationIds.has(String(f.properties.station_id))).length;
const unclassifiedBgRoutes = blockGroupRouteFeatures.filter((f) => !Array.isArray(f.properties.road_segments)
  || f.properties.road_segments.length === 0).length;
const invalidRoadDistance = blockGroupRouteFeatures.filter((f) => {
  const p = f.properties;
  const classified = Number(p.freeway_distance_mi) + Number(p.major_distance_mi) + Number(p.local_distance_mi);
  return Math.abs(classified - Number(p.distance_mi)) > 0.05;
}).length;
console.log(`${orphanRoutes === 0 ? 'PASS' : 'FAIL'}  Routes with unknown tract GEOID: ${orphanRoutes}`);
console.log(`${orphanBgRoutes === 0 ? 'PASS' : 'FAIL'}  Block-group routes with unknown GEOID or station ID: ${orphanBgRoutes}`);
console.log(`${orphanCatchments === 0 ? 'PASS' : 'FAIL'}  Catchments with unknown station ID: ${orphanCatchments}`);
console.log(`${unclassifiedBgRoutes === 0 ? 'PASS' : 'FAIL'}  Candidate routes without road classes: ${unclassifiedBgRoutes}`);
console.log(`${invalidRoadDistance === 0 ? 'PASS' : 'FAIL'}  Candidate routes with invalid road-distance totals: ${invalidRoadDistance}`);

if (failed || orphanRoutes || orphanCatchments || orphanBgRoutes || unclassifiedBgRoutes || invalidRoadDistance) {
  console.error('\nValidation failed');
  process.exitCode = 1;
} else {
  console.log('\nAll reachability web assets validated');
}
