from pathlib import Path
import geopandas as gpd
import osmnx as ox


project_root = Path(__file__).resolve().parents[1]

graph_file = project_root / "data" / "cache" / "osmnx" / "la_drive_10mi.graphml"

new_origin_file = (
    project_root
    / "data"
    / "processed"
    / "la_block_group_origins_population_weighted.geojson"
)

baseline_file = (
    project_root
    / "data"
    / "processed"
    / "la_block_group_origins_snapped.geojson"
)

output_file = (
    project_root
    / "data"
    / "processed"
    / "la_block_group_origins_population_weighted_snapped.geojson"
)

print("Loading road network...")
graph = ox.load_graphml(graph_file)

print("Road nodes:", f"{len(graph.nodes):,}")
print("Road edges:", f"{len(graph.edges):,}")

origins = gpd.read_file(new_origin_file).to_crs("EPSG:4326")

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

print("\nPOPULATION-WEIGHTED ORIGINS")
print("Origins:", f"{len(origins):,}")
print("Unique GEOIDs:", f"{origins['GEOID'].nunique():,}")
print("Unique road nodes:", f"{origins['road_node'].nunique():,}")
print("Median snap distance:", f"{origins['snap_distance_m'].median():,.1f} m")
print("95th percentile:", f"{origins['snap_distance_m'].quantile(0.95):,.1f} m")
print("Maximum snap distance:", f"{origins['snap_distance_m'].max():,.1f} m")

for threshold in [250, 500, 1000]:
    count = (origins["snap_distance_m"] > threshold).sum()
    print(f"Origins above {threshold:,} m:", f"{count:,}")

if baseline_file.exists():
    baseline = gpd.read_file(baseline_file)[["GEOID", "snap_distance_m"]]
    baseline = baseline.rename(columns={"snap_distance_m": "baseline_snap_m"})

    comparison = origins[["GEOID", "snap_distance_m"]].merge(
        baseline,
        on="GEOID",
        how="inner",
        validate="one_to_one",
    )

    comparison["improvement_m"] = (
        comparison["baseline_snap_m"] - comparison["snap_distance_m"]
    )

    print("\nCOMPARISON WITH INTERNAL REPRESENTATIVE POINTS")
    print("Matched origins:", f"{len(comparison):,}")
    print(
        "Origins with shorter snap distance:",
        f"{(comparison['improvement_m'] > 0).sum():,}",
    )
    print(
        "Median distance improvement:",
        f"{comparison['improvement_m'].median():,.1f} m",
    )
    print(
        "Maximum distance improvement:",
        f"{comparison['improvement_m'].max():,.1f} m",
    )

print("Saved to:", output_file)