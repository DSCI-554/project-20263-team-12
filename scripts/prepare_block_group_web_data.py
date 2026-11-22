import json
from pathlib import Path

import geopandas as gpd
import networkx as nx
import osmnx as ox
import pandas as pd
from shapely.geometry import LineString, mapping, shape


project_root = Path(__file__).resolve().parents[1]
processed_dir = project_root / "data" / "processed"
graph_file = project_root / "data" / "cache" / "osmnx" / "la_drive_10mi.graphml"

polygon_file = processed_dir / "la_block_groups_access_real.geojson"
origin_file = processed_dir / "la_block_group_access_metrics_real.geojson"
option_file = processed_dir / "la_block_group_station_options_real.json"
station_file = processed_dir / "la_dcfc_stations_snapped.geojson"

polygon_output = processed_dir / "la_block_groups.geojson"
option_output = processed_dir / "la_block_group_station_options.json"
route_output = processed_dir / "la_block_group_routes.geojson"
catchment_output = processed_dir / "station_catchments_15min.json"

maximum_nearest_candidates = 5
maximum_high_capacity_candidates = 3
geometry_tolerance_m = 12
route_shard_count = 32


def osm_values(value):
    if isinstance(value, (list, tuple, set)):
        return [str(item) for item in value]
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return []
    return [str(value)]


def classify_road(highway):
    values = set(osm_values(highway))
    if values.intersection({"motorway", "motorway_link"}):
        return "freeway"
    if values.intersection(
        {
            "trunk",
            "trunk_link",
            "primary",
            "primary_link",
            "secondary",
            "secondary_link",
        }
    ):
        return "major"
    return "local"


def first_osm_value(value):
    values = osm_values(value)
    return values[0] if values else None


def round_coordinates(value, digits=5):
    if isinstance(value, (list, tuple)):
        if value and isinstance(value[0], (int, float)):
            return [round(number, digits) for number in value]
        return [round_coordinates(item, digits) for item in value]
    return value


def compact_geometry(geometry):
    geojson = mapping(geometry)
    geojson["coordinates"] = round_coordinates(geojson["coordinates"])
    return shape(geojson)


def census_tract_label(geoid):
    tract_code = str(geoid)[:11][-6:]
    whole = int(tract_code[:4])
    decimal = tract_code[4:]
    return str(whole) if decimal == "00" else f"{whole}.{decimal}"


print("Loading real block-group results...")
polygons = gpd.read_file(polygon_file).to_crs("EPSG:4326")
origins = gpd.read_file(origin_file).to_crs("EPSG:4326")
stations = gpd.read_file(station_file).to_crs("EPSG:4326")

with open(option_file, encoding="utf-8") as file:
    option_document = json.load(file)

stations["station_id"] = stations["ID"].astype(str)
stations["road_node"] = stations["road_node_id"].astype(str).astype(int)
stations["ports"] = pd.to_numeric(stations["EV DC Fast Count"], errors="coerce").fillna(0).astype(int)
station_ports = stations.set_index("station_id")["ports"].to_dict()

origins["road_node"] = origins["road_node"].astype(str).astype(int)

print("Simplifying polygon geometry for the web...")
web_polygons = polygons.to_crs("EPSG:32611")
web_polygons["geometry"] = web_polygons.geometry.simplify(geometry_tolerance_m, preserve_topology=True)
web_polygons = web_polygons.to_crs("EPSG:4326")
web_polygons["geometry"] = web_polygons.geometry.map(compact_geometry)
web_polygons["parent_tract"] = web_polygons["GEOID"].astype(str).str[:11]

web_columns = [
    "GEOID",
    "NAMELSAD",
    "parent_tract",
    "population",
    "renter_percent",
    "multifamily_5plus_percent",
    "origin_lon",
    "origin_lat",
    "origin_method",
    "origin_block_geoid20",
    "travel_time_min",
    "reachable_15min",
    "nearest_station_id",
    "nearest_station_name",
    "nearest_station_ports",
    "stations_5min",
    "ports_5min",
    "stations_10min",
    "ports_10min",
    "stations_15min",
    "ports_15min",
    "geometry",
]
web_polygons = web_polygons[web_columns]

print("Selecting compact station candidate lists...")
candidate_options = {}
all_options = option_document["by_block_group"]
block_group_index = {geoid: index for index, geoid in enumerate(web_polygons["GEOID"].astype(str))}
catchment_indices = {station_id: [] for station_id in stations["station_id"]}

for geoid, options in all_options.items():
    for item in options:
        catchment_indices[str(item["station_id"])].append(block_group_index[geoid])
    nearest = sorted(options, key=lambda item: (item["travel_time_min"], item["distance_mi"]))[
        :maximum_nearest_candidates
    ]
    high_capacity = sorted(
        options,
        key=lambda item: (-station_ports.get(str(item["station_id"]), 0), item["travel_time_min"]),
    )[:maximum_high_capacity_candidates]
    selected = {str(item["station_id"]): item for item in nearest + high_capacity}
    candidate_options[geoid] = sorted(
        selected.values(),
        key=lambda item: (item["travel_time_min"], item["distance_mi"]),
    )

print("Creating candidate-station route geometry...")
graph = ox.load_graphml(graph_file)

print("Assigning readable nearest-road labels...")
_, graph_edges = ox.graph_to_gdfs(graph)
named_edges = graph_edges[graph_edges["name"].notna()].copy()
named_edges["nearest_road_name"] = named_edges["name"].map(first_osm_value)
named_edges = named_edges[named_edges["nearest_road_name"].notna()][
    ["nearest_road_name", "geometry"]
].to_crs("EPSG:32611")
origin_points = gpd.GeoDataFrame(
    web_polygons[["GEOID"]].copy(),
    geometry=gpd.points_from_xy(web_polygons["origin_lon"], web_polygons["origin_lat"]),
    crs="EPSG:4326",
).to_crs("EPSG:32611")
road_labels = gpd.sjoin_nearest(origin_points, named_edges, how="left", distance_col="nearest_road_distance_m")
road_labels = road_labels.sort_values("nearest_road_distance_m").drop_duplicates("GEOID")
road_name_by_geoid = road_labels.set_index("GEOID")["nearest_road_name"].to_dict()
road_distance_by_geoid = road_labels.set_index("GEOID")["nearest_road_distance_m"].to_dict()
web_polygons["nearest_road_name"] = web_polygons["GEOID"].map(road_name_by_geoid)
web_polygons["nearest_road_distance_m"] = web_polygons["GEOID"].map(road_distance_by_geoid).round(1)
web_polygons["location_label"] = web_polygons["nearest_road_name"].map(
    lambda name: f"Near {name}" if pd.notna(name) else "Location within Los Angeles"
)
web_polygons["block_group_label"] = web_polygons.apply(
    lambda row: f"{row['NAMELSAD']} · Census Tract {census_tract_label(row['GEOID'])}",
    axis=1,
)

station_by_id = stations.set_index("station_id")
origin_by_geoid = origins.set_index("GEOID")

route_requests_by_station_node = {}
for geoid, options in candidate_options.items():
    origin = origin_by_geoid.loc[geoid]
    for rank, option in enumerate(options, start=1):
        station_id = str(option["station_id"])
        station = station_by_id.loc[station_id]
        station_node = int(station["road_node"])
        route_requests_by_station_node.setdefault(station_node, []).append(
            {
                "geoid": geoid,
                "origin_node": int(origin["road_node"]),
                "station_id": station_id,
                "rank": rank,
                "travel_time_min": float(option["travel_time_min"]),
            }
        )

route_records = []
route_distance_by_geoid = {}
reverse_graph = graph.reverse(copy=False)
total_station_nodes = len(route_requests_by_station_node)

for index, (station_node, requests) in enumerate(route_requests_by_station_node.items(), start=1):
    _, paths = nx.single_source_dijkstra(
        reverse_graph,
        station_node,
        cutoff=15 * 60,
        weight="travel_time",
    )
    for request in requests:
        reverse_path = paths.get(request["origin_node"])
        if not reverse_path:
            continue
        route_nodes = list(reversed(reverse_path))
        coordinates = [(graph.nodes[node]["x"], graph.nodes[node]["y"]) for node in route_nodes]
        if len(coordinates) < 2:
            continue
        distance_m = 0.0
        road_distance_m = {"freeway": 0.0, "major": 0.0, "local": 0.0}
        road_segments = []
        freeway_refs = set()
        for edge_index, (start, end) in enumerate(zip(route_nodes[:-1], route_nodes[1:])):
            edge = min(graph[start][end].values(), key=lambda item: float(item["travel_time"]))
            edge_distance_m = float(edge["length"])
            road_class = classify_road(edge.get("highway"))
            road_ref = first_osm_value(edge.get("ref"))
            road_name = first_osm_value(edge.get("name"))
            distance_m += edge_distance_m
            road_distance_m[road_class] += edge_distance_m
            if road_class == "freeway" and road_ref:
                freeway_refs.add(road_ref)
            road_label = road_ref or road_name
            previous_label = (
                road_segments[-1]["road_ref"] or road_segments[-1]["road_name"]
                if road_segments
                else None
            )
            same_segment = road_segments and road_segments[-1]["road_class"] == road_class and (
                road_class == "local" or previous_label == road_label
            )
            if same_segment:
                road_segments[-1]["end_index"] = edge_index + 1
                road_segments[-1]["distance_m"] += edge_distance_m
                if not road_segments[-1]["road_ref"] and road_ref:
                    road_segments[-1]["road_ref"] = road_ref
                if not road_segments[-1]["road_name"] and road_name:
                    road_segments[-1]["road_name"] = road_name
            else:
                road_segments.append(
                    {
                        "road_class": road_class,
                        "start_index": edge_index,
                        "end_index": edge_index + 1,
                        "distance_m": edge_distance_m,
                        "road_ref": road_ref,
                        "road_name": road_name,
                    }
                )
        station = station_by_id.loc[request["station_id"]]
        origin = origin_by_geoid.loc[request["geoid"]]
        distance_mi = round(distance_m / 1609.344, 2)
        if request["rank"] == 1:
            route_distance_by_geoid[request["geoid"]] = distance_mi
        compact_road_segments = [
            [
                segment["road_class"],
                segment["start_index"],
                segment["end_index"],
                round(segment["distance_m"], 1),
                segment["road_ref"],
                segment["road_name"],
            ]
            for segment in road_segments
        ]
        route_records.append(
            {
                "block_group": request["geoid"],
                "block_group_name": origin["NAMELSAD"],
                "station_id": request["station_id"],
                "station_name": station["Station Name"],
                "rank": request["rank"],
                "travel_time_min": round(request["travel_time_min"], 2),
                "distance_mi": distance_mi,
                "freeway_distance_mi": round(road_distance_m["freeway"] / 1609.344, 2),
                "major_distance_mi": round(road_distance_m["major"] / 1609.344, 2),
                "local_distance_mi": round(road_distance_m["local"] / 1609.344, 2),
                "uses_freeway": road_distance_m["freeway"] > 0,
                "freeway_refs": sorted(freeway_refs),
                "road_segments": compact_road_segments,
                "ports": int(station["ports"]),
                "network": station["EV Network"],
                "routed": True,
                "provider": "OpenStreetMap/OSMnx",
                "geometry": LineString(coordinates),
            }
        )
    if index % 25 == 0 or index == total_station_nodes:
        print(f"Processed {index:,} / {total_station_nodes:,} candidate station nodes")

web_polygons["route_distance_mi"] = web_polygons["GEOID"].map(route_distance_by_geoid)
routes = gpd.GeoDataFrame(route_records, geometry="geometry", crs="EPSG:4326")
routes["geometry"] = routes.geometry.map(compact_geometry)

polygon_document = json.loads(web_polygons.to_json(drop_id=True))
polygon_document["metadata"] = {
    "synthetic": False,
    "geography": "2024 Census block groups assigned to the City of Los Angeles",
    "origin_method": "Population-weighted 2020 Census block, snapped to the OSM driving network",
    "feature_count": len(web_polygons),
    "geometry_simplification_m": geometry_tolerance_m,
    "coordinate_decimal_places": 5,
}

option_web_document = {
    "metadata": {
        **option_document["metadata"],
        "candidate_strategy": "Up to 12 nearest plus 8 highest-capacity stations within 15 minutes",
        "complete_counts_note": "Polygon metrics count all reachable stations and reported ports; the list is a compact candidate subset.",
        "maximum_candidates_per_block_group": maximum_nearest_candidates + maximum_high_capacity_candidates,
    },
    "by_block_group": candidate_options,
}

with open(polygon_output, "w", encoding="utf-8") as file:
    json.dump(polygon_document, file, ensure_ascii=False, separators=(",", ":"))

with open(option_output, "w", encoding="utf-8") as file:
    json.dump(option_web_document, file, ensure_ascii=False, separators=(",", ":"))

catchment_document = {
    "metadata": {
        "geography": "City of Los Angeles populated Census block groups",
        "threshold_minutes": 15,
        "index_note": "Indices refer to feature order in la_block_groups.geojson.",
    },
    "by_station": {
        station_id: {"block_group_indices": indices}
        for station_id, indices in catchment_indices.items()
    },
}

with open(catchment_output, "w", encoding="utf-8") as file:
    json.dump(catchment_document, file, ensure_ascii=False, separators=(",", ":"))

route_document = json.loads(routes.to_json(drop_id=True))
route_metadata = {
    "route_count": len(routes),
    "route_scope": "Displayed candidate DCFC stations for each block group",
    "travel_time_type": "Estimated free-flow driving time",
    "shard_count": route_shard_count,
    "shard_rule": "integer block-group GEOID modulo shard_count",
}
route_shards = [[] for _ in range(route_shard_count)]
for feature in route_document["features"]:
    shard = int(feature["properties"]["block_group"]) % route_shard_count
    route_shards[shard].append(feature)

for shard, features in enumerate(route_shards):
    shard_output = processed_dir / f"la_block_group_routes_{shard:02d}.geojson"
    with open(shard_output, "w", encoding="utf-8") as file:
        json.dump(
            {"type": "FeatureCollection", "metadata": {**route_metadata, "shard": shard}, "features": features},
            file,
            ensure_ascii=False,
            separators=(",", ":"),
        )

with open(route_output, "w", encoding="utf-8") as file:
    json.dump(
        {"type": "FeatureCollection", "metadata": route_metadata, "features": []},
        file,
        ensure_ascii=False,
        separators=(",", ":"),
    )

print("\nWEB OUTPUT")
print("Block groups:", f"{len(web_polygons):,}")
print("Candidate routes:", f"{len(routes):,}")
print(
    "Candidate options:",
    f"{sum(len(options) for options in candidate_options.values()):,}",
)
print("Saved:")
print(polygon_output)
print(option_output)
print(route_output)
print(catchment_output)
