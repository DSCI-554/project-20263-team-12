from pathlib import Path
import geopandas as gpd
import pandas as pd


project_root = Path(__file__).resolve().parents[1]

block_group_file = (
    project_root / "data" / "processed" / "la_block_groups_real.geojson"
)
block_file = (
    project_root / "data" / "raw" / "tl_2020_06037_tabblock20.zip"
)
population_file = (
    project_root / "data" / "raw" / "decennial_2020_la_county_blocks.csv"
)
city_file = (
    project_root / "data" / "processed" / "la_city_boundary.geojson"
)

polygon_output = (
    project_root
    / "data"
    / "processed"
    / "la_block_groups_real_origins.geojson"
)
point_output = (
    project_root
    / "data"
    / "processed"
    / "la_block_group_origins_population_weighted.geojson"
)

print("Loading block groups and Census blocks...")

block_groups = gpd.read_file(block_group_file).to_crs("EPSG:4326")
blocks = gpd.read_file(f"zip://{block_file}")

population = pd.read_csv(
    population_file,
    dtype={
        "geoid20": "string",
        "block_group_geoid20": "string",
        "state": "string",
        "county": "string",
        "tract": "string",
        "block": "string",
    },
)

blocks = blocks.merge(
    population,
    left_on="GEOID20",
    right_on="geoid20",
    how="left",
    validate="one_to_one",
)

if blocks["population_2020"].isna().any():
    raise ValueError("Some Census blocks did not match population data.")

blocks["block_group_geoid20"] = blocks["GEOID20"].str[:12]

block_points = gpd.GeoDataFrame(
    blocks.drop(columns="geometry"),
    geometry=gpd.points_from_xy(
        pd.to_numeric(blocks["INTPTLON20"]),
        pd.to_numeric(blocks["INTPTLAT20"]),
    ),
    crs=blocks.crs,
)

city = gpd.read_file(city_file).to_crs(block_points.crs)
city_geometry = city.geometry.union_all()

inside_city = (
    block_points.geometry.within(city_geometry)
    | block_points.geometry.touches(city_geometry)
)

target_geoids = set(block_groups["GEOID"])
block_points = block_points[
    inside_city
    & block_points["block_group_geoid20"].isin(target_geoids)
].copy()

print("Candidate blocks inside LA City:", f"{len(block_points):,}")

block_points = block_points.to_crs("EPSG:32611")
block_points["point_x"] = block_points.geometry.x
block_points["point_y"] = block_points.geometry.y

blocks_by_group = {
    geoid: group.copy()
    for geoid, group in block_points.groupby("block_group_geoid20")
}

fallback_points = block_groups.copy()
fallback_points["geometry"] = fallback_points.geometry.representative_point()

origin_records = []

for _, block_group in block_groups.iterrows():
    geoid = block_group["GEOID"]
    candidates = blocks_by_group.get(geoid)

    if candidates is None or candidates.empty:
        fallback = fallback_points.loc[
            fallback_points["GEOID"] == geoid
        ].iloc[0]

        origin_records.append(
            {
                "GEOID": geoid,
                "origin_lon": fallback.geometry.x,
                "origin_lat": fallback.geometry.y,
                "origin_method": "representative_point_fallback",
                "origin_block_geoid20": None,
                "origin_block_population_2020": None,
                "inside_city_block_population_2020": 0,
                "inside_city_occupied_housing_2020": 0,
            }
        )
        continue

    population_total = candidates["population_2020"].sum()
    occupied_total = candidates["occupied_housing_units_2020"].sum()

    if population_total > 0:
        eligible = candidates[candidates["population_2020"] > 0].copy()
        weights = eligible["population_2020"]
        method = "population_weighted_block"
    elif occupied_total > 0:
        eligible = candidates[
            candidates["occupied_housing_units_2020"] > 0
        ].copy()
        weights = eligible["occupied_housing_units_2020"]
        method = "housing_weighted_block"
    else:
        fallback = fallback_points.loc[
            fallback_points["GEOID"] == geoid
        ].iloc[0]

        origin_records.append(
            {
                "GEOID": geoid,
                "origin_lon": fallback.geometry.x,
                "origin_lat": fallback.geometry.y,
                "origin_method": "representative_point_fallback",
                "origin_block_geoid20": None,
                "origin_block_population_2020": None,
                "inside_city_block_population_2020": population_total,
                "inside_city_occupied_housing_2020": occupied_total,
            }
        )
        continue

    weighted_x = (eligible["point_x"] * weights).sum() / weights.sum()
    weighted_y = (eligible["point_y"] * weights).sum() / weights.sum()

    distance_squared = (
        (eligible["point_x"] - weighted_x) ** 2
        + (eligible["point_y"] - weighted_y) ** 2
    )

    selected = eligible.loc[distance_squared.idxmin()]
    selected_point = gpd.GeoSeries(
        [selected.geometry],
        crs="EPSG:32611",
    ).to_crs("EPSG:4326").iloc[0]

    origin_records.append(
        {
            "GEOID": geoid,
            "origin_lon": selected_point.x,
            "origin_lat": selected_point.y,
            "origin_method": method,
            "origin_block_geoid20": selected["GEOID20"],
            "origin_block_population_2020": selected["population_2020"],
            "inside_city_block_population_2020": population_total,
            "inside_city_occupied_housing_2020": occupied_total,
        }
    )

origins = pd.DataFrame(origin_records)

if origins["GEOID"].duplicated().any():
    raise ValueError("Duplicate origin GEOIDs found.")

if len(origins) != len(block_groups):
    raise ValueError("Origin count does not match block-group count.")

block_groups = block_groups.rename(
    columns={
        "origin_lon": "internal_point_lon",
        "origin_lat": "internal_point_lat",
    }
)

block_groups = block_groups.merge(
    origins,
    on="GEOID",
    how="left",
    validate="one_to_one",
)

origin_points = gpd.GeoDataFrame(
    block_groups.drop(columns="geometry"),
    geometry=gpd.points_from_xy(
        block_groups["origin_lon"],
        block_groups["origin_lat"],
    ),
    crs="EPSG:4326",
)

block_groups.to_file(polygon_output, driver="GeoJSON")
origin_points.to_file(point_output, driver="GeoJSON")

print("\nRESULTS")
print("Block groups:", f"{len(block_groups):,}")
print("Origins:", f"{len(origin_points):,}")
print("\nOrigin methods:")
print(origin_points["origin_method"].value_counts().to_string())
print(
    "\nOrigins with populated source block:",
    f"{origin_points['origin_block_geoid20'].notna().sum():,}",
)
print(
    "Total 2020 population represented:",
    f"{origin_points['inside_city_block_population_2020'].sum():,.0f}",
)
print("Saved polygons to:", polygon_output)
print("Saved origins to:", point_output)