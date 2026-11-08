from pathlib import Path

import geopandas as gpd


project_root = Path(__file__).resolve().parents[1]

input_file = (
    project_root
    / "data"
    / "processed"
    / "la_census_tracts_acs.geojson"
)

output_file = (
    project_root
    / "data"
    / "processed"
    / "la_tract_origins.geojson"
)


tracts = gpd.read_file(input_file)

if tracts["GEOID"].duplicated().any():
    raise ValueError("Duplicate tract GEOIDs found")

if tracts.crs is None:
    raise ValueError("Input tract CRS is missing")


# Use a projected CRS while calculating representative points.
tracts_utm = tracts.to_crs("EPSG:32611")

origins = tracts_utm.copy()
origins["geometry"] = origins.geometry.representative_point()

origins = origins.to_crs("EPSG:4326")


keep_columns = [
    "GEOID",
    "NAMELSAD",
    "population",
    "occupied_housing_units",
    "renter_occupied_units",
    "renter_percent",
    "total_housing_units",
    "multifamily_5plus_units",
    "multifamily_5plus_percent",
    "geometry",
]

origins = origins[keep_columns]

if not origins.geometry.is_valid.all():
    raise ValueError("Invalid origin point geometry found")

if origins.geometry.is_empty.any():
    raise ValueError("Empty origin point geometry found")

origins.to_file(
    output_file,
    driver="GeoJSON",
)

print(f"Tract origins created: {len(origins):,}")
print(f"Unique GEOIDs: {origins['GEOID'].nunique():,}")
print(f"CRS: {origins.crs}")
print(f"Saved to: {output_file}")
