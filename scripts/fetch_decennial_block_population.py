import os
from pathlib import Path
import pandas as pd
import requests


project_root = Path(__file__).resolve().parents[1]
output_file = project_root / "data" / "raw" / "decennial_2020_la_county_blocks.csv"
output_file.parent.mkdir(parents=True, exist_ok=True)

variables = {
    "P1_001N": "population_2020",
    "H1_001N": "housing_units_2020",
    "H1_002N": "occupied_housing_units_2020",
    "H1_003N": "vacant_housing_units_2020",
}

api_url = "https://api.census.gov/data/2020/dec/pl"
parameters = {
    "get": ",".join(["NAME", *variables.keys()]),
    "for": "block:*",
    "in": "state:06 county:037 tract:*",
}

api_key = os.getenv("CENSUS_API_KEY")

if api_key:
    parameters["key"] = api_key
else:
    print("Warning: CENSUS_API_KEY is not set. Attempting request without a key.")

print("Downloading 2020 Decennial Census LA County block data...")

response = requests.get(api_url, params=parameters, timeout=180)
response.raise_for_status()
records = response.json()

if len(records) < 2:
    raise ValueError("The Census API returned no block records.")

blocks = pd.DataFrame(records[1:], columns=records[0])
blocks = blocks.rename(columns=variables)

for column in variables.values():
    blocks[column] = pd.to_numeric(blocks[column], errors="coerce")

blocks["geoid20"] = (
    blocks["state"]
    + blocks["county"]
    + blocks["tract"]
    + blocks["block"]
)

blocks["block_group_geoid20"] = (
    blocks["state"]
    + blocks["county"]
    + blocks["tract"]
    + blocks["block"].str[0]
)

if blocks["geoid20"].duplicated().any():
    raise ValueError("Duplicate Census block GEOIDs found.")

if blocks[list(variables.values())].isna().any().any():
    raise ValueError("Missing population or housing values found.")

if (blocks[list(variables.values())] < 0).any().any():
    raise ValueError("Negative population or housing values found.")

output_columns = [
    "geoid20",
    "block_group_geoid20",
    "state",
    "county",
    "tract",
    "block",
    "population_2020",
    "housing_units_2020",
    "occupied_housing_units_2020",
    "vacant_housing_units_2020",
]

blocks[output_columns].to_csv(output_file, index=False)

print("LA County Census blocks:", f"{len(blocks):,}")
print("Unique block GEOIDs:", f"{blocks['geoid20'].nunique():,}")
print(
    "Unique block-group GEOIDs:",
    f"{blocks['block_group_geoid20'].nunique():,}",
)
print(
    "Populated blocks:",
    f"{(blocks['population_2020'] > 0).sum():,}",
)
print(
    "Blocks with occupied housing:",
    f"{(blocks['occupied_housing_units_2020'] > 0).sum():,}",
)
print(
    "Zero-population blocks:",
    f"{(blocks['population_2020'] == 0).sum():,}",
)
print(
    "Total LA County population:",
    f"{blocks['population_2020'].sum():,.0f}",
)
print("Saved to:", output_file)