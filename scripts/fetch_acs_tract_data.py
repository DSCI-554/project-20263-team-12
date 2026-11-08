from pathlib import Path
import json
import os
import urllib.parse
import urllib.request

import geopandas as gpd
import numpy as np
import pandas as pd

import ssl
import certifi


project_root = Path(__file__).resolve().parents[1]
raw_dir = project_root / "data" / "raw"
processed_dir = project_root / "data" / "processed"

tract_file = processed_dir / "la_census_tracts.geojson"
raw_output = raw_dir / "acs_2024_la_county_tracts.csv"
output_file = processed_dir / "la_census_tracts_acs.geojson"

raw_dir.mkdir(parents=True, exist_ok=True)
processed_dir.mkdir(parents=True, exist_ok=True)


api_key = os.environ.get("CENSUS_API_KEY")

if not api_key:
    raise RuntimeError(
        "CENSUS_API_KEY is not set. Run: "
        "export CENSUS_API_KEY='your-key'"
    )


# ACS variables:
# B01003_001E: total population
# B25003_001E: occupied housing units
# B25003_003E: renter-occupied housing units
# B25024_001E: total housing units
# B25024_006E: 5–9 units
# B25024_007E: 10–19 units
# B25024_008E: 20–49 units
# B25024_009E: 50 or more units

variables = [
    "NAME",
    "B01003_001E",
    "B25003_001E",
    "B25003_003E",
    "B25024_001E",
    "B25024_006E",
    "B25024_007E",
    "B25024_008E",
    "B25024_009E",
]

params = {
    "get": ",".join(variables),
    "for": "tract:*",
    "in": "state:06 county:037",
    "key": api_key,
}

url = (
    "https://api.census.gov/data/2024/acs/acs5?"
    + urllib.parse.urlencode(params)
)

print("Downloading 2024 ACS 5-year data...")

ssl_context = ssl.create_default_context(
    cafile=certifi.where()
)

with urllib.request.urlopen(
    url,
    context=ssl_context,
    timeout=60,
) as response:
    records = json.load(response)

acs = pd.DataFrame(
    records[1:],
    columns=records[0],
)

acs["GEOID"] = (
    acs["state"]
    + acs["county"]
    + acs["tract"]
)

rename_columns = {
    "B01003_001E": "population",
    "B25003_001E": "occupied_housing_units",
    "B25003_003E": "renter_occupied_units",
    "B25024_001E": "total_housing_units",
    "B25024_006E": "units_5_to_9",
    "B25024_007E": "units_10_to_19",
    "B25024_008E": "units_20_to_49",
    "B25024_009E": "units_50_plus",
}

acs = acs.rename(columns=rename_columns)

numeric_columns = list(rename_columns.values())

for column in numeric_columns:
    acs[column] = pd.to_numeric(
        acs[column],
        errors="coerce",
    )

    # Census sometimes uses negative values for missing data.
    acs.loc[acs[column] < 0, column] = np.nan


acs["multifamily_5plus_units"] = (
    acs["units_5_to_9"].fillna(0)
    + acs["units_10_to_19"].fillna(0)
    + acs["units_20_to_49"].fillna(0)
    + acs["units_50_plus"].fillna(0)
)

acs["renter_percent"] = np.where(
    acs["occupied_housing_units"] > 0,
    100
    * acs["renter_occupied_units"]
    / acs["occupied_housing_units"],
    np.nan,
)

acs["multifamily_5plus_percent"] = np.where(
    acs["total_housing_units"] > 0,
    100
    * acs["multifamily_5plus_units"]
    / acs["total_housing_units"],
    np.nan,
)

if acs["GEOID"].duplicated().any():
    raise ValueError("Duplicate ACS tract GEOIDs found")


# Preserve the downloaded tabular source.
acs.to_csv(
    raw_output,
    index=False,
)

print(f"LA County ACS tracts downloaded: {len(acs):,}")
print(f"Saved raw ACS data: {raw_output}")


la_tracts = gpd.read_file(tract_file)
la_tracts["GEOID"] = la_tracts["GEOID"].astype(str)

acs_columns = [
    "GEOID",
    "NAME",
    "population",
    "occupied_housing_units",
    "renter_occupied_units",
    "renter_percent",
    "total_housing_units",
    "multifamily_5plus_units",
    "multifamily_5plus_percent",
]

merged = la_tracts.merge(
    acs[acs_columns],
    on="GEOID",
    how="left",
    validate="one_to_one",
)

matched = merged["population"].notna().sum()
unmatched = merged["population"].isna().sum()

print(f"LA study-area tracts: {len(merged):,}")
print(f"Matched ACS tracts: {matched:,}")
print(f"Unmatched ACS tracts: {unmatched:,}")
print(
    "Total study-area population:",
    f"{merged['population'].sum():,.0f}"
)

if unmatched > 0:
    print("Unmatched GEOIDs:")
    print(
        merged.loc[
            merged["population"].isna(),
            "GEOID",
        ].tolist()
    )

merged.to_file(
    output_file,
    driver="GeoJSON",
)

print(f"Saved enriched tracts: {output_file}")
