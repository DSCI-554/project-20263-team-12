# ChargeReach LA

Public DC fast-charging need, shared supply and driving reachability in the City of Los Angeles.
The React application lives at the repository root and uses Bootstrap, deck.gl and MapLibre.

Public demonstration: [ChargeReach LA](https://dsci-554.github.io/project-20263-team-12/)

## Repository data policy

Raw or downloaded source data is not stored in Git. The following paths are intentionally ignored:

- `data/raw/`: AFDC, Census TIGER/Line, ACS and CEC source downloads
- `data/cache/`: the OSMnx HTTP cache and downloaded road-network GraphML
- `public/data/`: generated browser assets copied from the approved processed-data allowlist
- `dist/`: generated production build

The repository keeps only the nine derived files that the deployed application loads. This keeps clones and deployments smaller while preserving a reproducible frontend build. Source provenance, download dates, filters and limitations are documented in [data/metadata.md](data/metadata.md).

## Run locally

Use the latest Node.js LTS (`nvm install && nvm use`, if nvm is installed).

```bash
npm ci
npm run dev
```

Open the Local URL printed by Vite (normally `http://localhost:5173/project-20263-team-12/`).
The predev and prebuild hooks copy nine processed files into `public/data/`; Python routing and
API keys are not required to run the frontend. Do not edit generated `public/data/` copies.

```bash
npm run check        # copy assets, validate both datasets, build production output
npm run preview      # serve dist at the printed repository-subpath URL
```

## Rebuild the analysis data

Rebuilding the analysis is optional for frontend development because the nine web-facing derived files are committed under `data/processed/`. To reproduce the analysis from source data, first create the local Python environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

### Obtain source data

Create `data/raw/` locally. It is ignored by Git and must remain untracked.

| Source data | Official source | Retrieval method | Local location |
| --- | --- | --- | --- |
| AFDC Alternative Fuel Stations | [AFDC Data Downloads](https://afdc.energy.gov/data_download) | Manual CSV download using the filters below | `data/raw/alt_fuel_stations_110526.csv` |
| 2024 TIGER/Line California places | [Download ZIP](https://www2.census.gov/geo/tiger/TIGER2024/PLACE/tl_2024_06_place.zip) | Manual download and extraction | `data/raw/tl_2024_06_place/` |
| 2024 TIGER/Line California tracts | [Download ZIP](https://www2.census.gov/geo/tiger/TIGER2024/TRACT/tl_2024_06_tract.zip) | Manual download and extraction | `data/raw/tl_2024_06_tract/` |
| 2024 ACS 5-Year Estimates | [Census API dataset](https://api.census.gov/data/2024/acs/acs5.html) | Automatic download by `fetch_acs_tract_data.py` | `data/raw/acs_2024_la_county_tracts.csv` |
| OpenStreetMap road network | [OpenStreetMap](https://www.openstreetmap.org/) | Automatic download through OSMnx and Overpass | `data/cache/osmnx/` |
| CEC Electric Vehicle Chargers | [CEC ZEV Statistics](https://www.energy.ca.gov/zevstats) and [data files](https://www.energy.ca.gov/files/zev-and-infrastructure-stats-data) | Manual XLSX download; context and validation only | `data/raw/EV_Chargers_Last_updated_10-15-2026_ada.xlsx` |

For the AFDC download, select these options before exporting the CSV:

- Timeframe: **Current**
- Fuel type: **Electric**
- Station access: **Public**
- Station status: **Open**
- Country: **United States**
- State: **CA - California**
- File format: **CSV**

The AFDC file used for the current results was downloaded on November 4, 2026 Pacific Time, and the website-generated snapshot was dated November 5, 2026. Preserve the filename expected by `scripts/filter_afdc_dcfc.py`, or update the script path deliberately when using a newer snapshot.

Download and extract the two TIGER/Line ZIP files so these shapefiles exist:

```text
data/raw/tl_2024_06_place/tl_2024_06_place.shp
data/raw/tl_2024_06_tract/tl_2024_06_tract.shp
```

`fetch_acs_tract_data.py` downloads Los Angeles County tract records directly from the 2024 ACS 5-Year API. Set a Census API key before running it:

```bash
export CENSUS_API_KEY="your-key"
```

`download_osm_network.py` downloads the driving network for the City of Los Angeles 10-mile buffer and caches it under `data/cache/osmnx/`. The first request can take several minutes. The CEC workbook is not merged with AFDC and is not used for routing, so it is not required to rebuild the app.
Source-specific dates, fields, filters and limitations are preserved in
[data/metadata.md](data/metadata.md).

### Run the processing pipeline

Run the scripts from the repository root in this order:

```bash
python scripts/filter_afdc_dcfc.py
python scripts/prepare_la_geography.py
python scripts/fetch_acs_tract_data.py
python scripts/create_tract_origins.py
python scripts/download_osm_network.py
python scripts/snap_points_to_network.py
python scripts/compute_dcfc_reachability.py
python scripts/compute_accessible_dcfc_supply.py
python scripts/compute_renter_supply_2sfca.py
node scripts/generate_block_groups.mjs      # optional: rebuild the synthetic block-group demo layer
node scripts/compute_block_group_routes.mjs # optional: re-route the 5 nearest stations via OSRM
```

After rebuilding the processed data, validate the complete frontend bundle:

```bash
npm run check
```

## Pages and usage

- **Reachability map** (`#reachability`, default): Member 2’s interactive map with two independent layers:
  the original 1,108-tract choropleth and a block-group choropleth over Census Tract 2134.01, plus
  a metric legend in the map’s top-right corner, capacity-sized station points, routed road paths,
  station catchments, layer switches and a linked comparison chart. Click a block group to pick a
  residential origin; the map draws the five routed road paths to its nearest stations (hover a path
  for its drive time) and opens the “Nearby DCFC options” panel, which lists travel time, DCFC ports,
  connector type, network, operating hours and the reported price, with Nearest / Most ports / Lowest
  reported price sorting and 5/10/15-minute, minimum-port, connector, open-24-hours and pricing
  filters. Click a tract elsewhere in the city for the original tract detail, or a station for its
  catchment.
- **Need vs. supply** (`#need-supply`): Member 3’s actual Figma frame exported at 2× resolution, embedded as a clearly labelled static design preview for pre-submission. Its internal controls are not implemented. Click the image for full resolution or follow the original Figma link.
- Navigation uses URL hashes so direct links, refresh, back and forward work on GitHub Pages.
  Switching pages preserves map state. Data & method opens the shared explanation.

## Data and interpretation

| Asset in `data/processed/` | Use |
| --- | --- |
| `la_census_tracts_access_metrics.geojson` | 1,108 tract polygons, ACS context and reachability |
| `la_block_groups.geojson` | 8 synthetic block groups inside Tract 2134.01 |
| `la_block_group_station_options.json` | Per-block-group distance and travel-time options |
| `la_block_group_routes.geojson` | 40 OSRM road paths: 5 per synthetic block group |
| `la_dcfc_stations_snapped.geojson` | 404 public/open DCFC stations |
| `la_tract_nearest_dcfc_routes.geojson` | 1,106 nearest-station route geometries |
| `station_catchments_15min.json` | 404 catchments; six have no LA tracts |
| `la_city_boundary.geojson` | City boundary outline |
| `la_tract_renter_supply.json` | Member 3’s 2SFCA data, preserved for future implementation |
| `primary_summary.json` | Member 3’s computed summary |

The two missing route geometries correspond to origins snapped to a station node with zero network travel time. Origins are internal representative points, not population-weighted centroids.
All 1,108 tracts reach a station within 15 minutes, but reachable capacity varies. Travel times are estimated free-flow driving times, with no queues, outages or live traffic. Reachable ports must not be summed across tracts. 2SFCA uses only LA renter households as demand and can overstate supply near the study boundary. The eight block groups are synthetic: no block-group boundary or ACS file was available, so `scripts/generate_block_groups.mjs` subdivides Census Tract 2134.01 into a 4×2 grid, apportions the tract's ACS counts by polygon area with small deterministic variation, estimates every block-group travel time from straight-line distance at a minutes-per-mile factor calibrated to the tract's routed nearest-station time, and then replaces the five fastest options with real OSRM car routes (server-side, precomputed by scripts/compute_block_group_routes.mjs). They are for demonstrating the origin picker and are not valid for inference. AFDC reports no price for this snapshot, so every station shows “Not reported”; a missing price is never treated as free. See [data metadata](data/metadata.md) for provenance and limitations.

## Web-data optimization

The browser does not download the raw CSV, Excel, shapefile or GraphML inputs and does not run routing on page load. Python preprocessing computes the nearest-station routes, 5/10/15-minute station and port measures, station catchments and 2SFCA measures before deployment. The build-time allowlist in `scripts/copy_web_data.mjs` copies only the nine files listed above into the ignored `public/data/` directory. The validation scripts check record counts, join keys and expected summary statistics before Vite creates the production bundle. Intermediate analysis outputs remain local and are ignored unless they are part of the web-facing allowlist.

## Structure and integration ownership

```text
src/App.jsx                    Shared header, method panel and hash navigation
src/pages/ReachabilityPage.jsx  Member 2’s interactive map workspace
src/pages/PrimaryPage.jsx       Member 4’s integration of Member 3’s Figma export
src/components/                Member 2’s map, legend, controls, details and chart
src/lib/                       Reachability loader and encodings
public/design/                 Tracked Figma PNG (no Figma account needed to view it)
public/data/                   Generated web assets, ignored by Git
scripts/copy_web_data.mjs       Asset allowlist; excludes raw datasets and network cache
scripts/generate_block_groups.mjs  Synthetic block groups for Tract 2134.01 (demo only)
scripts/compute_block_group_routes.mjs  OSRM road paths for the five nearest stations
scripts/validate_*_data.mjs     Reachability targets and primary-data join validation
.github/workflows/deploy.yml    CI checks and GitHub Pages deployment
```

The integration branch combines `member2-reachability-map` and `member3-primary`. Their method, results and design notes remain in `README_MEMBER2.md` and `docs/member3/README_MEMBER3.md`. MapLibre 6 uses an explicit Vite worker URL; scoped deck.gl dependencies avoid unused loaders.

## GitHub Pages deployment

Deployment has been verified on GitHub Pages. Every data/design URL uses
`import.meta.env.BASE_URL`; the workflow supplies the repository name. For another hosting root, set `VITE_BASE=/` when building. No deployment token belongs in source control.

Workflow configuration follows [Vite’s GitHub Pages guidance](https://vite.dev/guide/static-deploy).
Map integration follows [react-map-gl’s MapLibre instructions](https://visgl.github.io/react-map-gl/docs/get-started).
