from pathlib import Path

import geopandas as gpd
import networkx as nx
import osmnx as ox
import pandas as pd
from shapely.geometry import LineString


project_root = Path(__file__).resolve().parents[1]

graph_file = (
    project_root
    / "data"
    / "cache"
    / "osmnx"
    / "la_drive_10mi.graphml"
)

origin_file = (
    project_root
    / "data"
    / "processed"
    / "la_tract_origins_snapped.geojson"
)

station_file = (
    project_root
    / "data"
    / "processed"
    / "la_dcfc_stations_snapped.geojson"
)

tract_file = (
    project_root
    / "data"
    / "processed"
    / "la_census_tracts_acs.geojson"
)

tract_output = (
    project_root
    / "data"
    / "processed"
    / "la_census_tracts_access.geojson"
)

origin_output = (
    project_root
    / "data"
    / "processed"
    / "la_tract_access_results.geojson"
)

route_output = (
    project_root
    / "data"
    / "processed"
    / "la_tract_nearest_dcfc_routes.geojson"
)


threshold_minutes = 15


print("Loading road network...")
graph = ox.io.load_graphml(graph_file)

origins = gpd.read_file(origin_file)
stations = gpd.read_file(station_file)
tracts = gpd.read_file(tract_file)


origins["road_node"] = (
    origins["road_node_id"]
    .astype(str)
    .astype(int)
)

stations["road_node"] = (
    stations["road_node_id"]
    .astype(str)
    .astype(int)
)

stations["EV DC Fast Count"] = pd.to_numeric(
    stations["EV DC Fast Count"],
    errors="coerce",
).fillna(0)


# When multiple stations use the same road node,
# select the station with the largest DCFC port count
# as the representative nearest station.
station_lookup = (
    stations
    .sort_values(
        "EV DC Fast Count",
        ascending=False,
    )
    .drop_duplicates("road_node")
    .set_index("road_node")
)

station_nodes = set(
    station_lookup.index.tolist()
)

print(f"Origin nodes: {origins['road_node'].nunique():,}")
print(f"Station road nodes: {len(station_nodes):,}")


# Reverse the directed graph so one multi-source Dijkstra run
# calculates travel from every origin toward its nearest station.
reverse_graph = graph.reverse(copy=False)

print("Calculating nearest-station travel times...")

distances, paths = nx.multi_source_dijkstra(
    reverse_graph,
    sources=station_nodes,
    weight="travel_time",
)


def route_length_meters(route):
    total = 0.0

    for start, end in zip(
        route[:-1],
        route[1:],
    ):
        edge_options = graph[start][end]

        best_edge = min(
            edge_options.values(),
            key=lambda edge: edge["travel_time"],
        )

        total += float(best_edge["length"])

    return total


results = []
route_records = []


for row in origins.itertuples(index=False):
    geoid = row.GEOID
    origin_node = row.road_node

    if origin_node not in distances:
        results.append(
            {
                "GEOID": geoid,
                "travel_time_min": None,
                "route_distance_mi": None,
                "reachable_15min": False,
                "nearest_station_id": None,
                "nearest_station_name": None,
                "nearest_station_ports": None,
            }
        )
        continue

    travel_time_min = (
        float(distances[origin_node]) / 60
    )

    # Path is station-to-origin in the reversed graph.
    # Reverse it to obtain origin-to-station order.
    route = list(
        reversed(paths[origin_node])
    )

    station_node = route[-1]
    station = station_lookup.loc[station_node]

    route_distance_mi = (
        route_length_meters(route) / 1609.344
    )

    results.append(
        {
            "GEOID": geoid,
            "travel_time_min": round(
                travel_time_min,
                2,
            ),
            "route_distance_mi": round(
                route_distance_mi,
                2,
            ),
            "reachable_15min": (
                travel_time_min
                <= threshold_minutes
            ),
            "nearest_station_id": str(
                station["ID"]
            ),
            "nearest_station_name": station[
                "Station Name"
            ],
            "nearest_station_ports": int(
                station["EV DC Fast Count"]
            ),
        }
    )

    coordinates = [
        (
            graph.nodes[node]["x"],
            graph.nodes[node]["y"],
        )
        for node in route
    ]

    if len(coordinates) >= 2:
        route_records.append(
            {
                "GEOID": geoid,
                "travel_time_min": round(
                    travel_time_min,
                    2,
                ),
                "route_distance_mi": round(
                    route_distance_mi,
                    2,
                ),
                "reachable_15min": (
                    travel_time_min
                    <= threshold_minutes
                ),
                "nearest_station_id": str(
                    station["ID"]
                ),
                "geometry": LineString(
                    coordinates
                ),
            }
        )


results_df = pd.DataFrame(results)

origins_access = origins.merge(
    results_df,
    on="GEOID",
    how="left",
    validate="one_to_one",
)

tracts_access = tracts.merge(
    results_df,
    on="GEOID",
    how="left",
    validate="one_to_one",
)

routes = gpd.GeoDataFrame(
    route_records,
    geometry="geometry",
    crs="EPSG:4326",
)


origins_access.to_file(
    origin_output,
    driver="GeoJSON",
)

tracts_access.to_file(
    tract_output,
    driver="GeoJSON",
)

routes.to_file(
    route_output,
    driver="GeoJSON",
)


reachable_count = int(
    results_df["reachable_15min"].sum()
)

unreachable_count = int(
    results_df["travel_time_min"]
    .isna()
    .sum()
)

population_total = (
    tracts_access["population"].sum()
)

population_reachable = (
    tracts_access.loc[
        tracts_access["reachable_15min"],
        "population",
    ].sum()
)

population_reachable_percent = (
    100
    * population_reachable
    / population_total
)


print("\nRESULTS")
print(f"Tracts analyzed: {len(results_df):,}")
print(
    "Tracts reachable within 15 minutes:",
    f"{reachable_count:,}",
)
print(
    "Tracts without a network route:",
    f"{unreachable_count:,}",
)
print(
    "Median travel time:",
    f"{results_df['travel_time_min'].median():.2f} min",
)
print(
    "95th percentile travel time:",
    f"{results_df['travel_time_min'].quantile(0.95):.2f} min",
)
print(
    "Population within 15 minutes:",
    f"{population_reachable:,.0f}",
)
print(
    "Population coverage:",
    f"{population_reachable_percent:.1f}%",
)

print("\nSaved:")
print(origin_output)
print(tract_output)
print(route_output)
