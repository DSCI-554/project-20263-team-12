import json
import math
from pathlib import Path
import geopandas as gpd
import networkx as nx
import osmnx as ox
import pandas as pd


project_root = Path(__file__).resolve().parents[1]

graph_file = project_root / "data" / "cache" / "osmnx" / "la_drive_10mi.graphml"
origin_file = (
    project_root
    / "data"
    / "processed"
    / "la_block_group_origins_population_weighted_snapped.geojson"
)
station_file = (
    project_root
    / "data"
    / "processed"
    / "la_dcfc_stations_snapped.geojson"
)
polygon_file = (
    project_root
    / "data"
    / "processed"
    / "la_block_groups_real_origins.geojson"
)

origin_output = (
    project_root
    / "data"
    / "processed"
    / "la_block_group_access_metrics_real.geojson"
)
polygon_output = (
    project_root
    / "data"
    / "processed"
    / "la_block_groups_access_real.geojson"
)
options_output = (
    project_root
    / "data"
    / "processed"
    / "la_block_group_station_options_real.json"
)

thresholds = [5, 10, 15]
maximum_seconds = max(thresholds) * 60


def haversine_miles(lon1, lat1, lon2, lat2):
    earth_radius_miles = 3958.7613
    lon1, lat1, lon2, lat2 = map(
        math.radians,
        [lon1, lat1, lon2, lat2],
    )

    delta_lon = lon2 - lon1
    delta_lat = lat2 - lat1

    value = (
        math.sin(delta_lat / 2) ** 2
        + math.cos(lat1)
        * math.cos(lat2)
        * math.sin(delta_lon / 2) ** 2
    )

    return 2 * earth_radius_miles * math.asin(math.sqrt(value))


print("Loading road network and data...")

graph = ox.load_graphml(graph_file)
origins = gpd.read_file(origin_file).to_crs("EPSG:4326")
stations = gpd.read_file(station_file).to_crs("EPSG:4326")
block_groups = gpd.read_file(polygon_file).to_crs("EPSG:4326")

origins["road_node"] = origins["road_node"].astype(str).astype(int)
stations["road_node"] = stations["road_node_id"].astype(str).astype(int)
stations["EV DC Fast Count"] = pd.to_numeric(
    stations["EV DC Fast Count"],
    errors="coerce",
).fillna(0)

if origins["GEOID"].duplicated().any():
    raise ValueError("Duplicate origin GEOIDs found.")

if stations["ID"].astype(str).duplicated().any():
    raise ValueError("Duplicate station IDs found.")

missing_origin_nodes = set(origins["road_node"]) - set(graph.nodes)
missing_station_nodes = set(stations["road_node"]) - set(graph.nodes)

if missing_origin_nodes:
    raise ValueError(f"Origin nodes missing from graph: {len(missing_origin_nodes)}")

if missing_station_nodes:
    raise ValueError(f"Station nodes missing from graph: {len(missing_station_nodes)}")

origin_node_to_geoids = (
    origins.groupby("road_node")["GEOID"]
    .apply(list)
    .to_dict()
)

origin_node_set = set(origin_node_to_geoids)
origin_by_geoid = origins.set_index("GEOID")

station_groups = {
    int(node): group.copy()
    for node, group in stations.groupby("road_node")
}

metrics = {}
options_by_geoid = {}

for geoid in origins["GEOID"]:
    metrics[geoid] = {}

    for minutes in thresholds:
        metrics[geoid][f"stations_{minutes}min"] = 0
        metrics[geoid][f"ports_{minutes}min"] = 0

    options_by_geoid[geoid] = []

reverse_graph = graph.reverse(copy=False)
total_station_nodes = len(station_groups)

print("Origins:", f"{len(origins):,}")
print("Unique origin nodes:", f"{len(origin_node_set):,}")
print("Stations:", f"{len(stations):,}")
print("Unique station nodes:", f"{total_station_nodes:,}")
print("Calculating network accessibility...")

for index, (station_node, station_group) in enumerate(
    station_groups.items(),
    start=1,
):
    distances = nx.single_source_dijkstra_path_length(
        reverse_graph,
        station_node,
        cutoff=maximum_seconds,
        weight="travel_time",
    )

    reached_origin_nodes = origin_node_set.intersection(distances)

    station_count = station_group["ID"].astype(str).nunique()
    port_count = int(station_group["EV DC Fast Count"].sum())

    for origin_node in reached_origin_nodes:
        seconds = float(distances[origin_node])
        travel_time_min = seconds / 60

        for geoid in origin_node_to_geoids[origin_node]:
            for minutes in thresholds:
                if seconds <= minutes * 60:
                    metrics[geoid][f"stations_{minutes}min"] += station_count
                    metrics[geoid][f"ports_{minutes}min"] += port_count

            origin = origin_by_geoid.loc[geoid]

            for _, station in station_group.iterrows():
                straight_line_distance = haversine_miles(
                    origin.geometry.x,
                    origin.geometry.y,
                    station.geometry.x,
                    station.geometry.y,
                )

                options_by_geoid[geoid].append(
                    {
                        "station_id": str(station["ID"]),
                        "distance_mi": round(straight_line_distance, 3),
                        "travel_time_min": round(travel_time_min, 3),
                        "travel_time_source": "osm_network",
                        "distance_source": "straight_line",
                        "routed": True,
                    }
                )

    if index % 25 == 0 or index == total_station_nodes:
        print(f"Processed {index:,} / {total_station_nodes:,} station nodes")

for geoid, options in options_by_geoid.items():
    options.sort(
        key=lambda item: (
            item["travel_time_min"],
            item["distance_mi"],
            item["station_id"],
        )
    )

    if options:
        nearest = options[0]
        station = stations[
            stations["ID"].astype(str) == nearest["station_id"]
        ].iloc[0]

        metrics[geoid]["travel_time_min"] = nearest["travel_time_min"]
        metrics[geoid]["nearest_station_id"] = nearest["station_id"]
        metrics[geoid]["nearest_station_name"] = station["Station Name"]
        metrics[geoid]["nearest_station_ports"] = int(
            station["EV DC Fast Count"]
        )
        metrics[geoid]["nearest_straight_line_distance_mi"] = nearest[
            "distance_mi"
        ]
        metrics[geoid]["reachable_15min"] = True
    else:
        metrics[geoid]["travel_time_min"] = None
        metrics[geoid]["nearest_station_id"] = None
        metrics[geoid]["nearest_station_name"] = None
        metrics[geoid]["nearest_station_ports"] = None
        metrics[geoid]["nearest_straight_line_distance_mi"] = None
        metrics[geoid]["reachable_15min"] = False

metrics_table = pd.DataFrame.from_dict(metrics, orient="index")
metrics_table.index.name = "GEOID"
metrics_table = metrics_table.reset_index()

origin_metrics = origins.merge(
    metrics_table,
    on="GEOID",
    how="left",
    validate="one_to_one",
)

polygon_metrics = block_groups.merge(
    metrics_table,
    on="GEOID",
    how="left",
    validate="one_to_one",
)

origin_metrics.to_file(origin_output, driver="GeoJSON")
polygon_metrics.to_file(polygon_output, driver="GeoJSON")

options_document = {
    "metadata": {
        "synthetic": False,
        "origin_count": len(origins),
        "station_count": len(stations),
        "station_node_count": total_station_nodes,
        "travel_time_source": "OSM directed driving network",
        "distance_source": "Straight-line distance for display only",
        "thresholds_minutes": thresholds,
        "price_note": "AFDC-reported free-text pricing; not a live quote and not available for every station.",
    },
    "by_block_group": options_by_geoid,
}

with open(options_output, "w", encoding="utf-8") as file:
    json.dump(options_document, file, ensure_ascii=False, separators=(",", ":"))

option_counts = pd.Series(
    {
        geoid: len(options)
        for geoid, options in options_by_geoid.items()
    }
)

print("\nRESULTS")
print("Block groups analyzed:", f"{len(origin_metrics):,}")
print(
    "Block groups without a station within 15 minutes:",
    f"{(option_counts == 0).sum():,}",
)
print("Minimum station options:", f"{option_counts.min():,}")
print("Median station options:", f"{option_counts.median():,.0f}")
print("Maximum station options:", f"{option_counts.max():,}")
print(
    "Median nearest-station time:",
    f"{origin_metrics['travel_time_min'].median():.2f} min",
)
print(
    "95th percentile nearest-station time:",
    f"{origin_metrics['travel_time_min'].quantile(0.95):.2f} min",
)
print(
    "Maximum nearest-station time:",
    f"{origin_metrics['travel_time_min'].max():.2f} min",
)
print("Saved origins to:", origin_output)
print("Saved polygons to:", polygon_output)
print("Saved station options to:", options_output)
