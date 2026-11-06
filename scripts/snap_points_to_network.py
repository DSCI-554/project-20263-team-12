from pathlib import Path

import geopandas as gpd
import osmnx as ox


PROJECT_ROOT = Path(__file__).resolve().parents[1]

GRAPH_FILE = (
    PROJECT_ROOT
    / "data"
    / "cache"
    / "osmnx"
    / "la_drive_10mi.graphml"
)

ORIGIN_FILE = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "la_tract_origins.geojson"
)

STATION_FILE = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "la_dcfc_stations_buffered.geojson"
)

ORIGIN_OUTPUT = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "la_tract_origins_snapped.geojson"
)

STATION_OUTPUT = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "la_dcfc_stations_snapped.geojson"
)


print("Loading road network...")
graph = ox.io.load_graphml(GRAPH_FILE)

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


origins = gpd.read_file(ORIGIN_FILE)
stations = gpd.read_file(STATION_FILE)

origins_snapped = snap_to_network(
    origins,
    "Tract origins",
)

stations_snapped = snap_to_network(
    stations,
    "DCFC stations",
)


origins_snapped.to_file(
    ORIGIN_OUTPUT,
    driver="GeoJSON",
)

stations_snapped.to_file(
    STATION_OUTPUT,
    driver="GeoJSON",
)


print("\nSaved:")
print(ORIGIN_OUTPUT)
print(STATION_OUTPUT)