// Copies only the web-facing processed files into public/data so the Vite build
// (and the GitHub Pages deployment) ships a small asset bundle instead of the raw
// 60+ MB shapefiles in data/raw.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'data', 'processed');
const dest = join(root, 'public', 'data');

const FILES = [
  'la_census_tracts_access_metrics.geojson',
  'la_block_groups.geojson',
  'la_block_group_station_options.json',
  'la_block_group_routes.geojson',
  'la_dcfc_stations_snapped.geojson',
  'la_tract_nearest_dcfc_routes.geojson',
  'station_catchments_15min.json',
  'la_city_boundary.geojson',
  'la_tract_renter_supply.json',
  'primary_summary.json',
];

const routeShards = readdirSync(src)
  .filter((file) => /^la_block_group_routes_\d{2}\.geojson$/.test(file))
  .sort();
FILES.push(...routeShards);

mkdirSync(dest, { recursive: true });

let copied = 0;
for (const file of FILES) {
  const from = join(src, file);
  if (!existsSync(from)) {
    console.error(`[copy-data] missing ${from}`);
    process.exitCode = 1;
    continue;
  }
  copyFileSync(from, join(dest, file));
  copied += 1;
  console.log(`[copy-data] ${file}`);
}

console.log(`[copy-data] ${copied}/${FILES.length} files ready in public/data`);
