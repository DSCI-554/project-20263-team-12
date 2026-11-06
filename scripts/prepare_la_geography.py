from pathlib import Path

import geopandas as gpd
import pandas as pd


PROJECT_ROOT = Path(__file__).resolve().parents[1]

PLACE_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "tl_2024_06_place"
    / "tl_2024_06_place.shp"
)

TRACT_FILE = (
    PROJECT_ROOT
    / "data"
    / "raw"
    / "tl_2024_06_tract"
    / "tl_2024_06_tract.shp"
)

STATION_FILE = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "ca_public_open_dcfc.csv"
)

OUTPUT_DIR = (
    PROJECT_ROOT
    / "data"
    / "processed"
)

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


# Read California incorporated places
places = gpd.read_file(PLACE_FILE)

print(f"California places: {len(places):,}")
print(f"Places CRS: {places.crs}")


# Los Angeles city has PLACEFP 44000
la_city = places[
    (places["STATEFP"] == "06")
    & (places["PLACEFP"] == "44000")
].copy()

if len(la_city) != 1:
    raise ValueError(
        f"Expected one Los Angeles city feature, found {len(la_city)}"
    )

print(
    "Selected place:",
    la_city.iloc[0]["NAMELSAD"]
)


# Save city boundary in web-map coordinates
la_city = la_city.to_crs("EPSG:4326")

la_city.to_file(
    OUTPUT_DIR / "la_city_boundary.geojson",
    driver="GeoJSON"
)


# Read California Census tracts
tracts = gpd.read_file(TRACT_FILE)

print(f"California tracts: {len(tracts):,}")
print(f"Tracts CRS: {tracts.crs}")

tracts = tracts[
    (tracts["STATEFP"] == "06")
    & (tracts["COUNTYFP"] == "037")
].copy()

print(
    "Los Angeles County tracts:",
    f"{len(tracts):,}"
)

tracts = tracts.to_crs("EPSG:4326")

tracts_utm = tracts.to_crs("EPSG:32611")
la_city_utm_for_selection = la_city.to_crs(
    "EPSG:32611"
)

la_boundary_geometry_utm = (
    la_city_utm_for_selection
    .geometry
    .union_all()
)

tract_internal_points = (
    tracts_utm
    .geometry
    .representative_point()
)

inside_la = tract_internal_points.within(
    la_boundary_geometry_utm
)

la_tracts = (
    tracts_utm[inside_la]
    .copy()
    .to_crs("EPSG:4326")
)

print(
    "Tracts assigned to Los Angeles city:",
    f"{len(la_tracts):,}"
)


# Check unique GEOIDs
if la_tracts["GEOID"].duplicated().any():
    raise ValueError(
        "Duplicate Census tract GEOIDs found"
    )


# Save only useful Census fields
tract_columns = [
    "STATEFP",
    "COUNTYFP",
    "TRACTCE",
    "GEOID",
    "NAME",
    "NAMELSAD",
    "ALAND",
    "AWATER",
    "geometry",
]

la_tracts = la_tracts[tract_columns]

la_tracts.to_file(
    OUTPUT_DIR / "la_census_tracts.geojson",
    driver="GeoJSON"
)


# Create a 10-mile city boundary buffer
# UTM Zone 11N is appropriate for Los Angeles
la_city_utm = la_city.to_crs("EPSG:32611")

BUFFER_METERS = 16093.44  # 10 miles

la_buffer_utm = la_city_utm.copy()

la_buffer_utm["geometry"] = (
    la_buffer_utm.geometry.buffer(
        BUFFER_METERS
    )
)

# Convert filtered stations into point geometry
stations = pd.read_csv(
    STATION_FILE,
    dtype={
        "ID": "string",
        "ZIP": "string",
    }
)

stations_gdf = gpd.GeoDataFrame(
    stations,
    geometry=gpd.points_from_xy(
        stations["Longitude"],
        stations["Latitude"],
    ),
    crs="EPSG:4326",
)

stations_utm = stations_gdf.to_crs(
    "EPSG:32611"
)

# Keep stations within the 10-mile buffer
buffer_geometry = (
    la_buffer_utm.geometry.union_all()
)

la_stations = stations_utm[
    stations_utm.geometry.within(
        buffer_geometry
    )
].copy()

print(
    "DCFC stations inside LA 10-mile buffer:",
    f"{len(la_stations):,}"
)

print(
    "DC fast ports inside buffer:",
    f"{la_stations['EV DC Fast Count'].sum():,.0f}"
)


# Return to longitude and latitude
la_stations = la_stations.to_crs(
    "EPSG:4326"
)

la_stations.to_file(
    OUTPUT_DIR
    / "la_dcfc_stations_buffered.geojson",
    driver="GeoJSON",
)


print("Saved:")
print(
    OUTPUT_DIR
    / "la_city_boundary.geojson"
)
print(
    OUTPUT_DIR
    / "la_census_tracts.geojson"
)
print(
    OUTPUT_DIR
    / "la_dcfc_stations_buffered.geojson"
)