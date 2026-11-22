import os
from pathlib import Path
import pandas as pd
import requests


project_root = Path(__file__).resolve().parents[1]
output_file = project_root / "data" / "raw" / "acs_2024_la_county_block_groups.csv"
output_file.parent.mkdir(parents=True, exist_ok=True)

estimate_variables = {
    "B01003_001E": "population",
    "B25003_001E": "occupied_housing_units",
    "B25003_003E": "renter_occupied_units",
    "B25024_001E": "total_housing_units",
    "B25024_006E": "multifamily_5_9_units",
    "B25024_007E": "multifamily_10_19_units",
    "B25024_008E": "multifamily_20_49_units",
    "B25024_009E": "multifamily_50plus_units",
}

moe_variables = {
    "B01003_001M": "population_moe",
    "B25003_001M": "occupied_housing_units_moe",
    "B25003_003M": "renter_occupied_units_moe",
    "B25024_001M": "total_housing_units_moe",
}

all_variables = {**estimate_variables, **moe_variables}

api_url = "https://api.census.gov/data/2024/acs/acs5"
parameters = {
    "get": ",".join(["NAME", *all_variables.keys()]),
    "for": "block group:*",
    "in": "state:06 county:037 tract:*",
}

api_key = os.getenv("CENSUS_API_KEY")

if api_key:
    parameters["key"] = api_key
else:
    print("Warning: CENSUS_API_KEY is not set. Attempting request without a key.")

print("Downloading 2024 ACS 5-year LA County block-group data...")

response = requests.get(api_url, params=parameters, timeout=120)
response.raise_for_status()
records = response.json()

if len(records) < 2:
    raise ValueError("The Census API returned no data.")

acs = pd.DataFrame(records[1:], columns=records[0])
acs = acs.rename(columns=all_variables)

for column in all_variables.values():
    acs[column] = pd.to_numeric(acs[column], errors="coerce")

acs["geoid"] = (
    acs["state"]
    + acs["county"]
    + acs["tract"]
    + acs["block group"]
)

multifamily_columns = [
    "multifamily_5_9_units",
    "multifamily_10_19_units",
    "multifamily_20_49_units",
    "multifamily_50plus_units",
]

acs["multifamily_5plus_units"] = acs[multifamily_columns].sum(
    axis=1,
    min_count=1,
)

occupied_denominator = acs["occupied_housing_units"].where(
    acs["occupied_housing_units"] > 0
)
housing_denominator = acs["total_housing_units"].where(
    acs["total_housing_units"] > 0
)

acs["renter_percent"] = (
    acs["renter_occupied_units"] / occupied_denominator * 100
)
acs["multifamily_5plus_percent"] = (
    acs["multifamily_5plus_units"] / housing_denominator * 100
)

if acs["geoid"].duplicated().any():
    raise ValueError("Duplicate ACS block-group GEOIDs found.")

output_columns = [
    "geoid",
    "NAME",
    "state",
    "county",
    "tract",
    "block group",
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
]

acs[output_columns].to_csv(output_file, index=False)

print("LA County ACS block groups:", f"{len(acs):,}")
print("Unique GEOIDs:", f"{acs['geoid'].nunique():,}")
print("Missing population:", f"{acs['population'].isna().sum():,}")
print("Zero-population block groups:", f"{(acs['population'] == 0).sum():,}")
print("Total LA County population:", f"{acs['population'].sum():,.0f}")
print("Saved to:", output_file)