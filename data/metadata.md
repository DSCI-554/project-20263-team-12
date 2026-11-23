# Data Metadata

## Project Scope

This project evaluates public DC fast-charging accessibility in the City of Los Angeles. The analysis combines station-level charger data, Census tract boundaries, American Community Survey demographic estimates, and an OpenStreetMap driving network.

The study area includes Census tracts assigned to the City of Los Angeles and public DC fast-charging stations within a 10-mile buffer of the city boundary.

---

## AFDC Alternative Fuel Stations

- Source organization: U.S. Department of Energy, Alternative Fuels Data Center
- Source page: https://afdc.energy.gov/data_download
- Dataset: Alternative Fuel Stations
- Timeframe: Current
- Website-generated snapshot date: November 5, 2026
- Downloaded: November 4, 2026, Pacific Time
- File format: CSV
- Geographic filter: California, United States
- Fuel type: Electric
- Station access: Public
- Station status: Open
- Raw file: `data/raw/alt_fuel_stations_110526.csv`
- Project use: Station locations, DC fast-charging port counts, station attributes, routing, and reachability calculations

### Processing performed

1. Retained records with `Fuel Type Code = ELEC`.
2. Retained records with `Access Code = public`.
3. Retained records with `Status Code = E`.
4. Retained records where `EV DC Fast Count > 0`.
5. Removed records with missing or invalid coordinates.
6. Preserved one record per AFDC station ID.
7. Reviewed records that shared identical coordinates.
8. Retained stations within a 10-mile buffer of the City of Los Angeles boundary.
9. Converted station coordinates to GeoJSON point geometry.
10. Snapped station points to the nearest node in the OpenStreetMap driving network.

### Processing results

- Original California records: 20,447
- Filtered California public/open DCFC stations: 2,774
- Filtered California DC fast ports: 19,681
- Stations in the Los Angeles 10-mile study buffer: 404
- DC fast ports in the Los Angeles study buffer: 3,025
- Unique station road nodes: 357

### Relevant source fields

- `ID`
- `Station Name`
- `Street Address`
- `City`
- `State`
- `ZIP`
- `Latitude`
- `Longitude`
- `EV DC Fast Count`
- `EV Connector Types`
- `EV Network`
- `Access Days Time`
- `Facility Type`
- `Date Last Confirmed`
- `Updated At`
- `Open Date`
- `Geocode Status`
- `Access Code`
- `Status Code`

---

## California Energy Commission EV Chargers

- Source organization: California Energy Commission
- Source page: https://www.energy.ca.gov/zevstats
- Download page: https://www.energy.ca.gov/files/zev-and-infrastructure-stats-data
- Dataset: Electric Vehicle Chargers in California
- File updated: October 15, 2026
- Data as of: June 30, 2026
- Downloaded: November 4, 2026, Pacific Time
- File format: XLSX
- Geographic coverage: California, summarized by county
- Raw file: `data/raw/EV_Chargers_Last_updated_10-15-2026_ada.xlsx`
- Project use: Contextual statistics, comparison, and validation only

### Important limitation

The CEC workbook contains county-level charging-port counts rather than station-level coordinates. It is not used for road routing or station catchment calculations.

CEC and AFDC records are not added together because the two datasets have different sources, geographic definitions, coverage, reporting dates, and update schedules.

---

## Census TIGER/Line Geography

- Source organization: U.S. Census Bureau
- Dataset: 2024 TIGER/Line Shapefiles
- State FIPS code: `06`
- Los Angeles County FIPS code: `037`
- Los Angeles city PLACEFP: `44000`
- Coordinate system in source files: EPSG:4269
- Web-map output coordinate system: EPSG:4326
- Projected analysis coordinate system: EPSG:32611
- Raw place directory: `data/raw/tl_2024_06_place/`
- Raw tract directory: `data/raw/tl_2024_06_tract/`
- Project use: Los Angeles city boundary and Census tract polygons

### Tract inclusion rule

Census tracts were first limited to Los Angeles County. A tract was assigned to the City of Los Angeles when its internal representative point fell within the Los Angeles city boundary.

This representative-point inclusion rule avoids including neighboring tracts that only touch the city boundary.

The resulting study area contains 1,108 Census tracts.

### Geographic processing

1. Selected the Los Angeles city boundary using `STATEFP = 06` and `PLACEFP = 44000`.
2. Limited tract records to Los Angeles County using `COUNTYFP = 037`.
3. Projected polygons to EPSG:32611 for distance and containment operations.
4. Selected tracts using the representative-point inclusion rule.
5. Created a 10-mile city-boundary buffer equal to 16,093.44 meters.
6. Converted final web-map datasets to EPSG:4326.

---

## American Community Survey

- Source organization: U.S. Census Bureau
- Dataset: 2024 ACS 5-Year Estimates, Detailed Tables
- API endpoint: https://api.census.gov/data/2024/acs/acs5
- Geographic unit: Census tract
- Geographic request: California, Los Angeles County
- Downloaded: November 5, 2026, Pacific Time
- Raw output: `data/raw/acs_2024_la_county_tracts.csv`
- Project use: Population, renter occupancy, and multifamily housing indicators

### ACS variables

| ACS variable | Derived field | Description |
|---|---|---|
| `B01003_001E` | `population` | Total population |
| `B25003_001E` | `occupied_housing_units` | Total occupied housing units |
| `B25003_003E` | `renter_occupied_units` | Renter-occupied housing units |
| `B25024_001E` | `total_housing_units` | Total housing units |
| `B25024_006E` | `units_5_to_9` | Housing units in structures with 5–9 units |
| `B25024_007E` | `units_10_to_19` | Housing units in structures with 10–19 units |
| `B25024_008E` | `units_20_to_49` | Housing units in structures with 20–49 units |
| `B25024_009E` | `units_50_plus` | Housing units in structures with 50 or more units |

### Derived demographic fields

`renter_percent` is calculated as:

```text
100 × renter_occupied_units / occupied_housing_units
```

`multifamily_5plus_units` is calculated as:

```text
units_5_to_9
+ units_10_to_19
+ units_20_to_49
+ units_50_plus
```

`multifamily_5plus_percent` is calculated as:

```text
100 × multifamily_5plus_units / total_housing_units
```

Percentages are recorded as missing when their denominator is zero.

### ACS merge results

- Los Angeles County ACS tracts downloaded: 2,498
- Los Angeles study-area tracts: 1,108
- Matched tract GEOIDs: 1,108
- Unmatched tract GEOIDs: 0
- Estimated study-area population: 3,841,342

---

## OpenStreetMap Driving Network

- Source organization: OpenStreetMap contributors
- Retrieval library: OSMnx 2.1.1
- Retrieval service: Overpass API
- Downloaded: November 5, 2026, Pacific Time
- Network type: Driving
- Study extent: City of Los Angeles boundary plus a 10-mile buffer
- Local graph file: `data/cache/osmnx/la_drive_10mi.graphml`
- OpenStreetMap license: Open Database License
- Required attribution: © OpenStreetMap contributors

### Network processing

1. Downloaded drivable OpenStreetMap roads within the 10-mile study buffer.
2. Preserved road direction and one-way restrictions represented in OpenStreetMap.
3. Used available OpenStreetMap `maxspeed` values where present.
4. Imputed missing road speeds using OSMnx road-class estimates.
5. Used a 40 km/h fallback when no other speed estimate was available.
6. Calculated free-flow edge travel time from edge length and estimated speed.
7. Saved the network locally as GraphML for reproducible routing.

### Network results

- Road nodes: 136,336
- Directed road edges: 364,470
- Edges missing estimated speed: 0
- Edges missing travel time: 0

The GraphML network and raw OSMnx HTTP cache are excluded from Git because they are large and reproducible from the download script.

---

## Routing Origins and Point Snapping

Each tract polygon was converted to an internal representative point. Representative points were used instead of polygon centroids because a centroid can fall outside an irregular polygon.

Tract origins and DCFC stations were snapped to their nearest nodes in the OpenStreetMap driving network.

### Tract-origin snapping results

- Tract origins: 1,108
- Unique origin road nodes: 1,108
- Median snap distance: 62.0 meters
- 95th percentile snap distance: 205.1 meters
- Maximum snap distance: 1,707.2 meters

### Station snapping results

- DCFC stations: 404
- Unique station road nodes: 357
- Median snap distance: 66.7 meters
- 95th percentile snap distance: 183.7 meters
- Maximum snap distance: 1,004.5 meters

Multiple charging stations can share one road-network node when they are colocated or located within the same facility.

---

## Reachability Method

Reachability is calculated on the directed OpenStreetMap driving network using Dijkstra shortest-path searches weighted by estimated free-flow travel time.

For each tract origin, the project calculates:

- Travel time to the nearest public/open DC fast-charging station
- Road distance to the nearest station
- Whether a station is reachable within 15 minutes
- Number of stations reachable within 5, 10, and 15 minutes
- Number of DC fast-charging ports reachable within 5, 10, and 15 minutes
- Route to the nearest station

A reversed directed graph is used for station-based searches. A search outward from a station in the reversed graph represents travel from tract origins toward that station in the original graph.

When multiple stations share the same road node, station counts and DC fast-port counts are aggregated at that node for accessibility calculations.

### Nearest-station results

- Tracts analyzed: 1,108
- Tracts with a network route: 1,108
- Median nearest-station travel time: 2.21 minutes
- 95th percentile nearest-station travel time: 4.88 minutes
- Maximum nearest-station travel time: 13.08 minutes
- Population within 15 minutes of at least one DCFC station: 3,841,342
- Population coverage within 15 minutes: 100.0%

### Reachability by threshold

- Within 3 minutes: 799 tracts, or 72.1%
- Within 5 minutes: 1,057 tracts, or 95.4%
- Within 7.5 minutes: 1,095 tracts, or 98.8%
- Within 10 minutes: 1,105 tracts, or 99.7%
- Within 15 minutes: 1,108 tracts, or 100.0%

### Accessible charging supply

| Threshold | Minimum stations | Median stations | Maximum stations | Minimum ports | Median ports | Maximum ports |
|---|---:|---:|---:|---:|---:|---:|
| 5 minutes | 0 | 5 | 46 | 0 | 37 | 236 |
| 10 minutes | 0 | 42 | 104 | 0 | 297 | 709 |
| 15 minutes | 3 | 112 | 205 | 20 | 786 | 1,596 |

Although every study-area tract can reach at least one station within 15 minutes, the amount of reachable charging supply differs substantially. For this reason, the map uses continuous travel time and accessible station/port counts in addition to binary reachability.

---

## Main Derived Fields

| Field | Description |
|---|---|
| `GEOID` | Census tract identifier |
| `population` | ACS total population |
| `renter_percent` | Percentage of occupied housing units that are renter occupied |
| `multifamily_5plus_percent` | Percentage of housing units in structures containing at least five units |
| `road_node_id` | Nearest OpenStreetMap road-node identifier |
| `snap_distance_m` | Distance from the source point to its assigned road node |
| `travel_time_min` | Estimated free-flow driving time to the nearest DCFC station |
| `route_distance_mi` | Road distance to the nearest DCFC station |
| `reachable_15min` | Whether at least one station is reachable within 15 minutes |
| `nearest_station_id` | AFDC ID of the representative nearest station |
| `nearest_station_name` | Name of the representative nearest station |
| `nearest_station_ports` | DC fast-port count at the representative nearest station |
| `stations_5min` | Number of stations reachable within 5 minutes |
| `ports_5min` | Number of DC fast ports reachable within 5 minutes |
| `stations_10min` | Number of stations reachable within 10 minutes |
| `ports_10min` | Number of DC fast ports reachable within 10 minutes |
| `stations_15min` | Number of stations reachable within 15 minutes |
| `ports_15min` | Number of DC fast ports reachable within 15 minutes |

---

## Frontend Data Files

The main frontend-ready files are:

- `data/processed/la_census_tracts_access_metrics.geojson`
  - Tract polygons, ACS equity indicators, nearest-station results, and accessible supply metrics
- `data/processed/la_dcfc_stations_snapped.geojson`
  - DCFC station points and associated road nodes
- `data/processed/la_tract_access_metrics.geojson`
  - Tract origin points and accessibility metrics
- `data/processed/la_tract_nearest_dcfc_routes.geojson`
  - Nearest-station route for each tract
- `data/processed/station_catchments_15min.json`
  - Lookup from each station ID to the tract GEOIDs in its 15-minute catchment
- `data/processed/la_city_boundary.geojson`
  - City of Los Angeles boundary

The station catchment lookup contains 404 stations. Six stations near the outer study-buffer boundary have no City of Los Angeles tract in their 15-minute catchment.

---

## Reproduction Order

Run the processing scripts in this order:

```bash
python scripts/filter_afdc_dcfc.py
python scripts/prepare_la_geography.py
python scripts/fetch_acs_tract_data.py
python scripts/create_tract_origins.py
python scripts/download_osm_network.py
python scripts/snap_points_to_network.py
python scripts/compute_dcfc_reachability.py
python scripts/compute_accessible_dcfc_supply.py
```

The Census API script requires a Census API key supplied through the environment:

```bash
export CENSUS_API_KEY="your-key"
```

API keys must not be committed to Git.

The Python environment was developed using Python 3.12. Install dependencies with:

```bash
python -m pip install -r requirements.txt
```

---

## Date Convention

Download dates use Pacific Time. Source-provided snapshot, confirmation, and update dates are preserved exactly as published.

The AFDC website-generated filename used a November 5, 2026 snapshot date, while the file was downloaded on November 4, 2026 Pacific Time.

---

## Data Separation

- Raw source files are preserved without modification under `data/raw/`.
- Cleaned and derived files are stored under `data/processed/`.
- Large reproducible OSMnx downloads are stored under `data/cache/` and excluded from Git.
- AFDC is the primary source for station-level mapping and reachability.
- CEC is a secondary source used for contextual and county-level statistics.
- ACS provides tract-level demographic and housing estimates.
- TIGER/Line provides geographic boundaries.
- OpenStreetMap provides the driving-network topology.

---

## Limitations

1. Travel times represent estimated free-flow conditions, not real-time or time-of-day traffic.
2. OSM road speeds are partly imputed where `maxspeed` is unavailable.
3. Routing does not model turn delays, charging-station queues, charger outages, pricing, reliability, or connector compatibility for a specific vehicle.
4. AFDC station records and port counts can change after the downloaded snapshot date.
5. Tract representative points approximate community origins and do not represent every resident’s exact location.
6. Snap distance is not added to network travel time.
7. ACS 5-year values are survey estimates and include sampling uncertainty.
8. Whole-tract ACS estimates are assigned using the representative-point inclusion rule; tract population is not spatially allocated within partially overlapping boundary areas.
9. Stations in the 10-mile buffer can serve Los Angeles residents even when the station is outside the city boundary.
10. Reachable station and port counts measure potential nearby supply, not guaranteed charger availability.
11. The same charging supply can be reachable from multiple tracts, so accessible port counts should not be summed across tracts as if they were unique ports.
12. CEC and AFDC totals should not be combined because their definitions and update schedules differ.
---

## Synthetic Block Groups (Member 2 Origin Picker)

No census block-group boundary file or block-group ACS table is part of the approved data
handoff, and none was present in the project workspace. To demonstrate the resident origin
picker without inventing a hidden data source, `scripts/generate_block_groups.mjs` derives eight
synthetic block groups inside Census Tract 2134.01 (GEOID `06037213401`, ACS population 4,457):

- The tract polygon is clipped into a 4 x 2 grid in longitude/latitude space.
- Population, occupied units, renter units, total units and multifamily 5+ units are apportioned
  by polygon area, with a small deterministic variation so the eight units are distinguishable.
  The eight populations sum to the tract total.
- Each block-group origin is the bounding-box centre of its polygon.
- Initial estimates use `great-circle miles x 2.277 minutes/mile`, calibrated so the tract
  centre reproduces the tract layer's routed nearest-station time (2.37 min).
- `scripts/compute_block_group_routes.mjs` then routes the twelve nearest stations with OSRM,
  keeps the five fastest, and recalibrates each block group's remaining estimates with the median
  routed minutes per straight-line mile (about 3.5-3.9 in this downtown area).
- `la_block_group_station_options.json` stores each origin's distance and travel time to every
  station within 15 minutes; routed entries are marked `routed: true`.

These records are labelled `synthetic: true` in the GeoJSON, shown as "Synthetic" in the detail
panel, and disclosed in the map legend and control panel. They are a demonstration device, not an
obtained dataset: do not use them for inference, and do not describe them as census observations.
Replacing them later only requires a real block-group GeoJSON with the same field names plus
regenerated station options.


### Routed block-group paths

`scripts/compute_block_group_routes.mjs` routes the eight nearest straight-line
stations from every synthetic block-group origin with the public OSRM demo server
(car profile), keeps the five fastest by routed duration, and writes
`data/processed/la_block_group_routes.geojson` (40 features, five per block group).
The same run replaces those five entries in `la_block_group_station_options.json`
with the routed duration and distance and marks them `routed: true`; all other
options keep the straight-line estimate and show an `est.` badge in the panel.

The geometry is the real OSM road network returned by OSRM. Durations are
free-flow car estimates with no traffic, queues, outages or charger reliability.
The OSRM demo server is a public best-effort service; the output is cached in the
repository so the deployed app does not call it at runtime. Re-running the script
requires network access and polite rate limiting (it pauses between requests).


## Residential buildings (Member 3)

- Source: OpenStreetMap contributors via the Overpass API (ODbL 1.0), downloaded November 2026 as 16 bounding-box tiles over the study area (`data/raw/osm_tiles/`, not committed).
- Tags kept: `building` = house, detached, bungalow (single-family); semidetached_house, terrace (attached); apartments, dormitory (multi-unit); residential (unspecified).
- Processing: `python scripts/prepare_residential_buildings.py` keeps each way's centroid only when it falls inside one of the 2,663 populated City of Los Angeles block groups, then splits the points into 0.04-degree grid chunks.
- Output: `data/processed/residential_buildings/index.json` (grid, chunk list, per-block-group counts by type) and `c_<gx>_<gy>.json` chunks of `[lon, lat, type, block_group_index]`. The block-group index refers to the feature order of `la_block_groups.geojson`; rerun the script whenever that file is regenerated.
- Result: 1,644,907 unique residential ways downloaded; 946,666 kept (740,909 single-family, 660 attached, 83,702 multi-unit, 121,395 unspecified) in 2,660 of 2,663 block groups.
- Limitations: OSM tagging is incomplete and uneven; a building is a possible residential origin, not a verified household, and says nothing about EV ownership or home-charging access. Drive times still start from each block group's population-informed origin, not from the selected building.

## Raw vs. shared supply comparison (Member 3)

- `python scripts/compare_raw_vs_shared.py` writes `data/processed/primary_raw_vs_shared.json` from `la_block_groups.geojson`: correlations of renter share with raw reachable ports and with 2SFCA shared supply, high-need/low-supply counts under each measure, and renter-share quintile medians.
