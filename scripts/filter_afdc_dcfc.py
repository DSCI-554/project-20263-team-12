from pathlib import Path
import pandas as pd


project_root = Path(__file__).resolve().parents[1]

input_file = (
    project_root
    / "data"
    / "raw"
    / "alt_fuel_stations_110526.csv"
)

output_file = (
    project_root
    / "data"
    / "processed"
    / "ca_public_open_dcfc.csv"
)

df = pd.read_csv(
    input_file,
    low_memory=False,
    dtype={"ZIP": "string", "ID": "string"}
)

print(f"Original rows: {len(df):,}")

df["EV DC Fast Count"] = pd.to_numeric(
    df["EV DC Fast Count"],
    errors="coerce"
).fillna(0)

filtered = df[
    (df["Fuel Type Code"] == "ELEC")
    & (df["State"] == "CA")
    & (df["Access Code"].str.lower() == "public")
    & (df["Status Code"] == "E")
    & (df["EV DC Fast Count"] > 0)
    & (df["Latitude"].notna())
    & (df["Longitude"].notna())
].copy()

duplicate_ids = filtered["ID"].duplicated().sum()

duplicate_coordinates = filtered.duplicated(
    subset=["Latitude", "Longitude"],
    keep=False
).sum()


print(f"Filtered rows: {len(filtered):,}")
print(f"Unique station IDs: {filtered['ID'].nunique():,}")
print(f"Duplicate station IDs: {duplicate_ids:,}")
print(f"Rows sharing coordinates: {duplicate_coordinates:,}")
print(
    "Total DC fast ports:",
    f"{filtered['EV DC Fast Count'].sum():,.0f}"
)

shared_coordinates = filtered[
    filtered.duplicated(
        subset=["Latitude", "Longitude"],
        keep=False
    )
].sort_values(
    by=["Latitude", "Longitude", "ID"]
)

shared_coordinates.to_csv(
    project_root
    / "data"
    / "processed"
    / "dcfc_shared_coordinates_review.csv",
    index=False
)

columns_to_keep = [
    "ID",
    "Station Name",
    "Street Address",
    "City",
    "State",
    "ZIP",
    "Latitude",
    "Longitude",
    "EV DC Fast Count",
    "EV Connector Types",
    "EV Network",
    "EV Pricing",
    "Access Days Time",
    "Facility Type",
    "Date Last Confirmed",
    "Updated At",
    "Open Date",
    "Geocode Status",
    "Access Code",
    "Status Code",
]

filtered = filtered[columns_to_keep]

filtered = filtered.sort_values(
    by=["City", "Station Name", "ID"]
).reset_index(drop=True)

output_file.parent.mkdir(parents=True, exist_ok=True)

filtered["EV DC Fast Count"] = (
    filtered["EV DC Fast Count"]
    .round()
    .astype("Int64")
)

filtered["EV Pricing"] = (
    filtered["EV Pricing"]
    .astype("string")
    .str.replace(r"\s+", " ", regex=True)
    .str.strip()
)

filtered.to_csv(
    output_file,
    index=False
)

print(f"Saved to: {output_file}")

