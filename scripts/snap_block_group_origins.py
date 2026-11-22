from pathlib import Path
import geopandas as gpd
import osmnx as ox


project_root = Path(__file__).resolve().parents[1]

graph_file = project_root / "data" / "cache" / "osmnx" / "la_drive_10mi.graphml"
block_group_file = project_root / "data" / "processed" / "la_block_groups_real.geojson"
output_file = (
    project_root
    / "data"
    / "processed"
    / "la_block_group_origins_snapped.geojson"
)

print("Loading road network...")
graph = ox.load_graphml(graph_file)

print("Road nodes:", f"{len(graph.nodes):,}")
print("Road edges:", f"{len(graph.edges):,}")

block_groups = gpd.read_file(block_group_file)

origins = gpd.GeoDataFrame(
    block_groups.drop(columns="geometry"),
    geometry=gpd.points_from_xy(
        block_groups["origin_lon"],
        block_groups["origin_lat"],
    ),
    crs="EPSG:4326",
)

road_nodes, snap_distances = ox.distance.nearest_nodes(
    graph,
    X=origins.geometry.x.to_numpy(),
    Y=origins.geometry.y.to_numpy(),
    return_dist=True,
)

origins["road_node"] = road_nodes
origins["snap_distance_m"] = snap_distances

if origins["GEOID"].duplicated().any():
    raise ValueError("Duplicate block-group GEOIDs found.")

if origins["road_node"].isna().any():
    raise ValueError("Some origins were not snapped to a road node.")

origins.to_file(output_file, driver="GeoJSON")

print("\nRESULTS")
print("Block-group origins:", f"{len(origins):,}")
print("Unique GEOIDs:", f"{origins['GEOID'].nunique():,}")
print("Unique road nodes:", f"{origins['road_node'].nunique():,}")
print("Median snap distance:", f"{origins['snap_distance_m'].median():,.1f} m")
print(
    "95th percentile:",
    f"{origins['snap_distance_m'].quantile(0.95):,.1f} m",
)
print("Maximum snap distance:", f"{origins['snap_distance_m'].max():,.1f} m")

for threshold in [250, 500, 1000]:
    count = (origins["snap_distance_m"] > threshold).sum()
    print(f"Origins above {threshold:,} m:", f"{count:,}")

print("Saved to:", output_file)