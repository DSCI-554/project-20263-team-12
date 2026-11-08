from pathlib import Path

import geopandas as gpd
import osmnx as ox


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
    / "la_tract_origins.geojson"
)

station_file = (
    project_root
    / "data"
    / "processed"
    / "la_dcfc_stations_buffered.geojson"
)

origin_output = (
    project_root
    / "data"
    / "processed"
    / "la_tract_origins_snapped.geojson"
)

station_output = (
    project_root
    / "data"
    / "processed"
    / "la_dcfc_stations_snapped.geojson"
)


print("Loading road network...")
graph = ox.io.load_graphml(graph_file)

print(f"Road nodes: {graph.number_of_nodes():,}")
print(f"Road edges: {graph.number_of_edges():,}")


def snap_to_network(gdf, label):
    if gdf.crs is None:
        raise ValueError(f"{label} CRS is missing")

    gdf = gdf.to_crs("EPSG:4326").copy()

    nodes, distances = ox.distance.nearest_nodes(
        graph,
        X=gdf.geometry.x.to_numpy(),
        Y=gdf.geometry.y.to_numpy(),
        return_dist=True,
    )

    # Store node IDs as strings for safe GeoJSON serialization.
    gdf["road_node_id"] = [
        str(node) for node in nodes
    ]

    gdf["snap_distance_m"] = distances

    missing_nodes = sum(
        int(node) not in graph.nodes
        for node in nodes
    )

    if missing_nodes:
        raise ValueError(
            f"{missing_nodes} {label} road nodes "
            "were not found in the graph"
        )

    print(f"\n{label}: {len(gdf):,}")
    print(
        "Unique road nodes:",
        f"{gdf['road_node_id'].nunique():,}",
    )
    print(
        "Median snap distance:",
        f"{gdf['snap_distance_m'].median():,.1f} m",
    )
    print(
        "95th percentile:",
        f"{gdf['snap_distance_m'].quantile(0.95):,.1f} m",
    )
    print(
        "Maximum snap distance:",
        f"{gdf['snap_distance_m'].max():,.1f} m",
    )

    return gdf


origins = gpd.read_file(origin_file)
stations = gpd.read_file(station_file)

origins_snapped = snap_to_network(
    origins,
    "Tract origins",
)

stations_snapped = snap_to_network(
    stations,
    "DCFC stations",
)


origins_snapped.to_file(
    origin_output,
    driver="GeoJSON",
)

stations_snapped.to_file(
    station_output,
    driver="GeoJSON",
)


print("\nSaved:")
print(origin_output)
print(station_output)
