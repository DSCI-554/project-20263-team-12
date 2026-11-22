# ChargeReach LA

ChargeReach LA is an interactive dashboard for examining potential public DC fast-charging need, shared charging supply, and driving reachability across the City of Los Angeles. The application combines a primary need-versus-supply analysis with network-based routes and nearby-station choices in one React, deck.gl, and MapLibre interface.

Public dashboard: [ChargeReach LA](https://dsci-554.github.io/project-20263-team-12/)

## What the dashboard shows

The default view answers the primary question: **Where is potential charging need high but shared reachable DC fast-charging supply low?**

- **Potential need** is represented by the ACS renter-occupied housing share. It is a proxy for households that may be less able to install private home charging.
- **Shared supply** is a two-step floating catchment area (2SFCA) measure of reported DC fast-charging ports per 1,000 renter households. Each station's installed ports are shared among renter households in all block groups that can reach it within a 15-minute estimated free-flow drive.
- A 3-by-3 bivariate color matrix combines need and supply terciles. Magenta identifies high-need, low-supply priority areas.
- Gray areas are labelled **No renter-household data**. They are not necessarily unpopulated; they cannot be classified because the denominator required by the primary measure is absent or zero.

The same dashboard also supports reachability analysis:

- Estimated free-flow drive time to the nearest reported public/open DCFC station
- A routed path from a selected residential origin to a selected station
- Counts of reported stations and installed DC fast-charging ports reachable within 5, 10, and 15 minutes
- Population, renter-occupied housing share, and multifamily 5+ unit share for demographic context
- A nearby-station panel with travel time, distance, reported ports, connectors, network, access hours, and reported price when available

Users can select a block group, compare nearby stations by distance or reported port capacity, filter station choices, select a station, inspect the routed path, and view whether the route uses freeways, major roads, or local streets. Station catchments show which populated block groups can reach a selected station within 15 minutes.

## Study area and spatial units

The analysis contains:

- 2,663 populated 2024 Census block groups assigned to the City of Los Angeles
- 404 public, open stations with at least one reported DC fast-charging port inside the city boundary plus a 10-mile station and road-network buffer
- A directed OpenStreetMap driving network with 136,336 nodes and 364,470 edges

Each block-group origin is placed inside a populated 2020 Census block and then snapped to the nearest drivable OSM road node. This population-informed origin avoids routing from empty land inside a large polygon. The map also gives each area a readable location label such as `Near Columbus Avenue`, derived from the nearest named OSM road to its origin. This label is descriptive rather than an official neighborhood name; the formal block-group number, census tract, and GEOID remain available in the interface.

## Run the dashboard locally

Use the latest Node.js LTS release.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173/project-20263-team-12/`.

Useful commands:

```bash
npm run check    # copy web data, validate datasets, and build the production app
npm run preview  # preview the production build
```

`public/data/` is generated from the approved files in `data/processed/`; do not edit its contents directly.

## Repository data policy

Raw and downloaded data are not stored in Git. The following paths are ignored:

- `data/raw/`: AFDC, Census, ACS, Decennial Census, and optional CEC downloads
- `data/cache/`: the OSMnx road-network GraphML and request cache
- `public/data/`: generated browser copies of processed assets
- `dist/`: generated production build
- `.venv/` and `node_modules/`: local dependencies

Only processed assets required by the deployed application are tracked. Route data are split into 32 shards and loaded on demand, so the browser does not download every candidate route at startup. Source provenance, dates, filters, and limitations are documented in [data/metadata.md](data/metadata.md).

## Reproduce the analysis

Rebuilding the analysis is optional for frontend work because the web-facing processed assets are committed. To reproduce it, create a local Python environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
mkdir -p data/raw data/cache/osmnx
```

### Source data

| Source | Purpose | Retrieval | Expected local path |
| --- | --- | --- | --- |
| [AFDC Alternative Fuel Stations](https://afdc.energy.gov/data_download) | Station locations, reported DCFC ports, connectors, network, hours, and price where reported | Manual CSV export | `data/raw/alt_fuel_stations_110526.csv` |
| [2024 TIGER/Line California places](https://www2.census.gov/geo/tiger/TIGER2024/PLACE/tl_2024_06_place.zip) | City of Los Angeles boundary | Download and extract | `data/raw/tl_2024_06_place/tl_2024_06_place.shp` |
| [2024 TIGER/Line California tracts](https://www2.census.gov/geo/tiger/TIGER2024/TRACT/tl_2024_06_tract.zip) | Legacy tract outputs and comparisons | Download and extract | `data/raw/tl_2024_06_tract/tl_2024_06_tract.shp` |
| [2024 TIGER/Line California block groups](https://www2.census.gov/geo/tiger/TIGER2024/BG/tl_2024_06_bg.zip) | Final analysis polygons | Download ZIP | `data/raw/tl_2024_06_bg.zip` |
| [2020 LA County Census blocks](https://www2.census.gov/geo/tiger/TIGER2020PL/LAYER/TABBLOCK/2020/tl_2020_06037_tabblock20.zip) | Population-informed origin placement | Download ZIP | `data/raw/tl_2020_06037_tabblock20.zip` |
| [2024 ACS 5-Year API](https://api.census.gov/data/2024/acs/acs5.html) | Population and housing characteristics | Downloaded by project scripts | `data/raw/acs_2024_la_county_*.csv` |
| [2020 Decennial Census API](https://api.census.gov/data/2020/dec/pl.html) | Block population and occupied housing | Downloaded by project script | `data/raw/decennial_2020_la_county_blocks.csv` |
| [OpenStreetMap](https://www.openstreetmap.org/) | Directed drivable network, road classes, names, length, and speed information | Downloaded through OSMnx/Overpass | `data/cache/osmnx/la_drive_10mi.graphml` |
| [CEC ZEV Statistics](https://www.energy.ca.gov/zevstats) | Context and validation only | Optional manual XLSX download | `data/raw/EV_Chargers_Last_updated_10-15-2026_ada.xlsx` |

For the AFDC export, select **Current**, **Electric**, **Public**, **Open**, **United States**, **California**, and **CSV**. The current analysis uses the snapshot generated November 5, 2026 and downloaded November 4, 2026 Pacific Time. CEC data are not merged with AFDC and are not used for routing.

The ACS scripts use a Census API key:

```bash
export CENSUS_API_KEY="your-key"
```

### Processing pipeline

Run the scripts from the repository root in this order:

```bash
# Stations, boundary, legacy tract analysis, and road network
python scripts/filter_afdc_dcfc.py
python scripts/prepare_la_geography.py
python scripts/fetch_acs_tract_data.py
python scripts/create_tract_origins.py
python scripts/download_osm_network.py
python scripts/snap_points_to_network.py
python scripts/compute_dcfc_reachability.py
python scripts/compute_accessible_dcfc_supply.py
python scripts/compute_renter_supply_2sfca.py

# Final real block-group analysis
python scripts/fetch_acs_block_group_data.py
python scripts/prepare_block_groups.py
python scripts/fetch_decennial_block_population.py
python scripts/create_population_weighted_origins.py
python scripts/snap_population_weighted_origins.py
python scripts/compute_block_group_accessibility.py
python scripts/prepare_block_group_web_data.py
python scripts/compute_block_group_primary_metrics.py

# Copy, validate, and build the web application
npm run check
```

The OSM download is the slowest step and may take several minutes. Once created, the ignored GraphML cache can be reused for subsequent runs.

## Analysis and interaction details

### Primary need-versus-supply view

The primary metric uses real Census block groups rather than synthetic subdivisions. The 2SFCA computation first divides every station's reported ports among reachable renter households, then sums the resulting shared capacity for each block group. The dashboard classifies both renter share and shared supply into three data-driven classes and combines them in a bivariate map. The explicit matrix legend shows the direction of both variables and identifies the high-need, low-supply priority class.

### Reachability and station choice

OSMnx supplies or estimates edge speeds and computes free-flow travel time. Multi-source shortest-path searches calculate nearest-station time and 5/10/15-minute accessible supply. The candidate panel uses network travel times and precomputed routes rather than straight-line distance. Selecting a station updates the displayed route and route details, including named freeway references when present and distance traveled on freeway, major-road, and local-street segments.

### Optimized web assets

Python preprocessing performs spatial joins, routing, station catchments, and 2SFCA calculations before deployment. The browser receives simplified, rounded, UI-focused attributes rather than raw CSV, shapefile, or GraphML inputs. Candidate routes are divided into 32 GeoJSON shards using the block-group GEOID, allowing the app to fetch only the routes needed for the selected area. The build validation checks feature counts, identifiers, summary statistics, route references, and readable area labels before Vite creates the production bundle.

## Important interpretation limits

- Travel times are free-flow estimates and exclude congestion, signals, queues, incidents, and time of day; actual trips may be longer.
- Reported port counts describe installed capacity, not current availability or operating status at the moment of use.
- A missing AFDC price means **Not reported**, not free charging.
- One population-informed origin represents each block group; it does not describe every resident's exact starting point.
- Renter share is a proxy for potential need, not a count of EV owners or households that definitively lack home charging.
- Shared supply uses a 15-minute threshold and should not be summed across areas because the same station may serve multiple block groups.
- Demand is limited to City of Los Angeles block groups while nearby stations are included with a 10-mile buffer, so boundary areas may appear better supplied.

## Project structure

```text
src/App.jsx                         Integrated dashboard shell and shared state
src/components/                    Map, controls, legend, station list, details, and charts
src/lib/data.js                    Web-data loading and lazy route-shard loading
src/lib/metrics.js                 Primary, reachability, and context metric definitions
data/processed/                    Tracked deployment-ready analysis outputs
data/metadata.md                   Source provenance and field documentation
scripts/prepare_block_group_web_data.py
                                    Web polygons, road labels, and route shards
scripts/compute_block_group_primary_metrics.py
                                    2SFCA and primary bivariate classifications
scripts/copy_web_data.mjs          Explicit processed-data deployment allowlist
scripts/validate_web_data.mjs      Reachability, routes, labels, and asset validation
scripts/validate_primary_data.mjs  Primary-analysis validation
.github/workflows/deploy.yml       GitHub Pages checks and deployment
```

## Deployment

GitHub Pages deployment is handled by `.github/workflows/deploy.yml`. Application and data URLs use `import.meta.env.BASE_URL`, so the dashboard works under the repository subpath. No raw data, API key, or deployment token belongs in source control.

Workflow configuration follows [Vite's GitHub Pages guidance](https://vite.dev/guide/static-deploy), and map integration follows [react-map-gl's MapLibre guidance](https://visgl.github.io/react-map-gl/docs/get-started).
