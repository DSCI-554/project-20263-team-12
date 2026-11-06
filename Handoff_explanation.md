## Member 2 Frontend Handoff

### Member 1 Deliverables

Member 1 has completed the data cleaning, geographic preparation, ACS integration, road-network construction, point snapping, shortest-path routing, accessibility metrics, and station catchment calculations.

Member 2 does not need to rerun the Python processing pipeline or load the local GraphML road network to begin frontend development.

The frontend should use the processed GeoJSON and JSON files listed below.

### Start Here

1. Pull the latest `main` branch.
2. Coordinate with Member 4 to identify the React or Vue page and public data directory used by the application.
3. Begin with `la_census_tracts_access_metrics.geojson`.
4. Render the tract polygons as a deck.gl `GeoJsonLayer`.
5. Add the DCFC station layer.
6. Add metric selection, legend, tooltip, and layer toggles.
7. Add route selection and station catchment highlighting after the base map works.

### Required Frontend Files

#### 1. Tract choropleth

```text
data/processed/la_census_tracts_access_metrics.geojson
```

This is the primary map dataset. It contains 1,108 tract polygons with ACS demographic attributes and DCFC accessibility metrics.

Recommended default metric:

```text
ports_15min
```

Alternative selectable metrics:

```text
travel_time_min
stations_5min
ports_5min
stations_10min
ports_10min
stations_15min
ports_15min
renter_percent
multifamily_5plus_percent
```

Recommended travel-time legend classes:

```text
0–3 minutes
3–5 minutes
5–10 minutes
10–15 minutes
```

The binary `reachable_15min` field should not be the only choropleth because all 1,108 study-area tracts are reachable within 15 minutes.

#### 2. Charging-station points

```text
data/processed/la_dcfc_stations_snapped.geojson
```

This file contains 404 public/open DC fast-charging stations within the City of Los Angeles 10-mile study buffer.

Useful station fields include:

```text
ID
Station Name
Street Address
City
EV DC Fast Count
EV Connector Types
EV Network
Access Days Time
road_node_id
snap_distance_m
```

The map should use `EV DC Fast Count` to represent station capacity through point size or tooltip information.

#### 3. Nearest-station routes

```text
data/processed/la_tract_nearest_dcfc_routes.geojson
```

This file contains the nearest-station route for each tract.

Useful route fields include:

```text
GEOID
travel_time_min
route_distance_mi
reachable_15min
nearest_station_id
```

Do not display all routes at full opacity at the same time. This will create severe overplotting.

Recommended behavior:

- Hide the route layer by default.
- When the user clicks a tract, filter the route layer to the selected `GEOID`.
- Display the selected tract’s route to its nearest DCFC station.
- Show travel time, route distance, and nearest-station information in a side panel or tooltip.

#### 4. Station catchments

```text
data/processed/station_catchments_15min.json
```

This file maps each AFDC station ID to the Census tract GEOIDs that can reach the station within 15 minutes.

Example structure:

```json
{
  "station-id": {
    "station_name": "Example Station",
    "road_node_id": "123456789",
    "tract_geoids": [
      "06037101110",
      "06037101220"
    ]
  }
}
```

Recommended station-click behavior:

1. Read the clicked station’s `ID`.
2. Convert the ID to a string.
3. Look up the station in `station_catchments_15min.json`.
4. Convert `tract_geoids` into a JavaScript `Set`.
5. Highlight tract polygons whose `GEOID` appears in the set.
6. Dim tracts outside the selected station’s catchment.
7. Display the station name, port count, network, and number of covered tracts.

Example lookup logic:

```javascript
const stationId = String(
  selectedStation.properties.ID
);

const catchment =
  stationCatchments[stationId];

const catchmentGeoids = new Set(
  catchment?.tract_geoids ?? []
);
```

Example tract-highlight logic:

```javascript
const isInCatchment =
  catchmentGeoids.has(
    String(feature.properties.GEOID)
  );
```

Six stations near the outer edge of the 10-mile buffer have no City of Los Angeles tract in their 15-minute catchment. The interface should handle an empty `tract_geoids` array without throwing an error.

#### 5. Tract origin points

```text
data/processed/la_tract_access_metrics.geojson
```

This file contains one representative origin point per tract. It can be used for debugging, optional origin markers, or selected-tract interaction.

It is not required for the default map view.

#### 6. Los Angeles boundary

```text
data/processed/la_city_boundary.geojson
```

Use this file for a city-boundary outline above the choropleth.

### Suggested Map Layers

Recommended layer order from bottom to top:

1. MapLibre basemap
2. Tract choropleth
3. Selected station catchment highlight
4. Los Angeles city-boundary outline
5. Selected tract route
6. DCFC station points
7. Selected origin or station highlight

### Required Interactions

Member 2 should implement:

- Metric dropdown or control
- Dynamic legend matching the selected metric
- Tract hover tooltip
- Station hover tooltip
- Tract click to display the nearest route
- Station click to display its 15-minute catchment
- Station layer toggle
- Route layer toggle
- Catchment layer toggle
- Selected-feature information panel
- Reset-selection control

### Suggested Tract Tooltip

The tract tooltip can show:

```text
Census tract GEOID
Population
Renter percentage
Multifamily 5+ percentage
Nearest-station travel time
Nearest-station route distance
Stations reachable within 5 minutes
Ports reachable within 5 minutes
Stations reachable within 15 minutes
Ports reachable within 15 minutes
```

Values should be formatted for readability:

- Percentages: one decimal place
- Travel time: one or two decimal places
- Distance: two decimal places
- Population and counts: comma-separated integers

### Suggested Station Tooltip

The station tooltip can show:

```text
Station name
Address
Charging network
DC fast-port count
Connector types
Access hours
```

### Data Loading in a Vite Application

If Member 4 places the processed files under the application’s `public/data/` directory, load them using the Vite base path so GitHub Pages subdirectory deployment works correctly.

Example:

```javascript
const dataUrl = `${import.meta.env.BASE_URL}data/la_census_tracts_access_metrics.geojson`;
```

Do not hardcode a root-relative path such as:

```javascript
/data/file.geojson
```

A root-relative path may fail when the website is deployed under a GitHub Pages repository subpath.

Member 2 should coordinate the final public asset location with Member 4 before copying or moving files.

### Important Interpretation Notes

- `travel_time_min` represents estimated free-flow driving time, not real-time traffic.
- `ports_15min` measures potentially reachable charging supply.
- Accessible ports should not be summed across tracts because the same charger can be reachable from multiple tracts.
- `renter_percent` and `multifamily_5plus_percent` are ACS estimates.
- A station outside the City of Los Angeles can still serve a Los Angeles tract because stations were retained within a 10-mile city-boundary buffer.
- Multiple stations can share the same road-network node.
- All tracts can reach at least one DCFC station within 15 minutes, but accessible supply varies substantially.

### Initial Validation Targets

Member 2 can use these values to confirm that the frontend loaded the correct files:

```text
Tract polygons: 1,108
DCFC stations: 404
Station catchment entries: 404
Stations with empty LA catchments: 6
Minimum ports reachable within 15 minutes: 20
Median ports reachable within 15 minutes: 786
Maximum ports reachable within 15 minutes: 1,596
Median nearest-station travel time: 2.21 minutes
Maximum nearest-station travel time: 13.08 minutes
```

### Definition of Done for Member 2

Member 2’s reachability map is ready for integration when:

- The tract choropleth renders correctly.
- The legend updates when the selected metric changes.
- All 404 station points load.
- Tract hover displays demographic and accessibility values.
- Clicking a tract displays only its nearest-station route.
- Clicking a station highlights its 15-minute tract catchment.
- Empty station catchments are handled safely.
- Layer toggles work.
- The map works under the GitHub Pages base path.
- The page remains readable without displaying all 1,108 routes simultaneously.