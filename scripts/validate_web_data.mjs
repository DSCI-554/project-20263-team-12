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

const catchmentSizes = Object.values(catchments).map((c) => (c.tract_geoids ?? []).length);
const empty = catchmentSizes.filter((n) => n === 0).length;

const checks = [
  ['Tract polygons', tracts.features.length, 1108],
  ['DCFC stations', stations.features.length, 404],
  ['Station catchment entries', Object.keys(catchments).length, 404],
  ['Stations with empty LA catchments', empty, 6],
  ['Minimum ports within 15 min', min(ports), 20],
  ['Median ports within 15 min', median(ports), 786.5],
  ['Maximum ports within 15 min', max(ports), 1596],
  ['Median nearest-station travel time', median(travel).toFixed(2), '2.21'],
  ['Maximum nearest-station travel time', max(travel).toFixed(2), '13.08'],
  ['Route geometries', routes.features.length, 1106],
  ['Synthetic block groups (tract 2134.01)', blockGroups.features.length, 8],
  ['Block groups flagged synthetic', blockGroups.features.filter((f) => f.properties.synthetic === true).length, 8],
  ['Block-group option lists', Object.keys(blockGroupOptions.by_block_group).length, 8],
  ['Block groups with parent tract', blockGroups.features.filter((f) => f.properties.parent_tract === '06037213401').length, 8],
  ['Routed block-group paths', blockGroupRoutes.features.length, 40],
  ['Block groups with five routed paths', new Set(blockGroupRoutes.features.map((f) => f.properties.block_group)).size, 8],
  ['Routed paths flagged as routed', blockGroupRoutes.features.filter((f) => f.properties.routed === true).length, 40],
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
const orphanCatchments = Object.keys(catchments).filter((id) => !stationIds.has(String(id))).length;
const blockGroupIds = new Set(blockGroups.features.map((f) => String(f.properties.GEOID)));
const orphanBgRoutes = blockGroupRoutes.features.filter((f) => !blockGroupIds.has(String(f.properties.block_group))
  || !stationIds.has(String(f.properties.station_id))).length;
console.log(`${orphanRoutes === 0 ? 'PASS' : 'FAIL'}  Routes with unknown tract GEOID: ${orphanRoutes}`);
console.log(`${orphanBgRoutes === 0 ? 'PASS' : 'FAIL'}  Block-group routes with unknown GEOID or station ID: ${orphanBgRoutes}`);
console.log(`${orphanCatchments === 0 ? 'PASS' : 'FAIL'}  Catchments with unknown station ID: ${orphanCatchments}`);

if (failed || orphanRoutes || orphanCatchments || orphanBgRoutes) {
  console.error('\nValidation failed');
  process.exitCode = 1;
} else {
  console.log('\nAll reachability web assets validated');
}
