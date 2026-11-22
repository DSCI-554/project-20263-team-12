from pathlib import Path
import geopandas as gpd
import pandas as pd


project_root = Path(__file__).resolve().parents[1]

block_group_file = project_root / "data" / "raw" / "tl_2024_06_bg.zip"
acs_file = project_root / "data" / "raw" / "acs_2024_la_county_block_groups.csv"
city_file = project_root / "data" / "processed" / "la_city_boundary.geojson"
output_file = project_root / "data" / "processed" / "la_block_groups_real.geojson"

print("Reading California block groups...")
block_groups = gpd.read_file(f"zip://{block_group_file}")

block_groups = block_groups[
    (block_groups["STATEFP"] == "06")
    & (block_groups["COUNTYFP"] == "037")
].copy()

print("LA County block groups:", f"{len(block_groups):,}")

city = gpd.read_file(city_file).to_crs(block_groups.crs)
city_geometry = city.geometry.union_all()

block_groups["selection_point"] = block_groups.geometry.representative_point()
inside_city = block_groups["selection_point"].apply(city_geometry.covers)

city_block_groups = block_groups[inside_city].copy()

print(
    "Block groups assigned to LA City:",
    f"{len(city_block_groups):,}",
)

acs = pd.read_csv(
    acs_file,
    dtype={
        "geoid": "string",
        "state": "string",
        "county": "string",
        "tract": "string",
        "block group": "string",
    },
)

city_block_groups = city_block_groups.merge(
    acs,
    left_on="GEOID",
    right_on="geoid",
    how="left",
    validate="one_to_one",
)

unmatched = city_block_groups["population"].isna().sum()
print("Unmatched ACS block groups:", f"{unmatched:,}")

if unmatched:
    unmatched_geoids = city_block_groups.loc[
        city_block_groups["population"].isna(),
        "GEOID",
    ].tolist()
    raise ValueError(f"Unmatched ACS GEOIDs: {unmatched_geoids[:20]}")

zero_population = (city_block_groups["population"] == 0).sum()
print("Zero-population LA City block groups:", f"{zero_population:,}")

city_block_groups = city_block_groups[
    city_block_groups["population"] > 0
].copy()

city_block_groups = city_block_groups.to_crs("EPSG:4326")
origin_points = city_block_groups.geometry.representative_point()

city_block_groups["origin_lon"] = origin_points.x
city_block_groups["origin_lat"] = origin_points.y
city_block_groups["synthetic"] = False
city_block_groups["selection_method"] = (
    "Internal representative point within City of Los Angeles boundary"
)

city_utm = city.to_crs("EPSG:32611")
block_groups_utm = city_block_groups.to_crs("EPSG:32611")
city_geometry_utm = city_utm.geometry.union_all()

intersection_area = block_groups_utm.geometry.intersection(
    city_geometry_utm
).area

city_block_groups["city_area_share"] = (
    intersection_area / block_groups_utm.geometry.area
).round(4)

output_columns = [
    "GEOID",
    "NAMELSAD",
    "STATEFP",
    "COUNTYFP",
    "TRACTCE",
    "BLKGRPCE",
    "population",
    "population_moe",
    "occupied_housing_units",
    "occupied_housing_units_moe",
    "renter_occupied_units",
    "renter_occupied_units_moe",
    "renter_percent",
    "total_housing_units",
    "total_housing_units_moe",
    "multifamily_5plus_units",
    "multifamily_5plus_percent",
    "origin_lon",
    "origin_lat",
    "synthetic",
    "selection_method",
    "city_area_share",
    "geometry",
]

city_block_groups = city_block_groups[output_columns]

if city_block_groups["GEOID"].duplicated().any():
    raise ValueError("Duplicate block-group GEOIDs found.")

if not city_block_groups.geometry.is_valid.all():
    raise ValueError("Invalid block-group geometry found.")

city_block_groups.to_file(output_file, driver="GeoJSON")

print("\nRESULTS")
print("Populated LA City block groups:", f"{len(city_block_groups):,}")
print("Unique GEOIDs:", f"{city_block_groups['GEOID'].nunique():,}")
print("Total population:", f"{city_block_groups['population'].sum():,.0f}")
print("CRS:", city_block_groups.crs)
print("Valid geometry:", city_block_groups.geometry.is_valid.all())
print(
    "Block groups with less than 99% of area inside LA City:",
    f"{(city_block_groups['city_area_share'] < 0.99).sum():,}",
)
print(
    "Minimum city area share:",
    f"{city_block_groups['city_area_share'].min():.4f}",
)
print("Saved to:", output_file)