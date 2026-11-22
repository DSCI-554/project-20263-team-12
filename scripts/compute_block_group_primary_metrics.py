import json
import statistics as stats
from pathlib import Path


project_root = Path(__file__).resolve().parents[1]
processed_dir = project_root / "data" / "processed"
block_group_file = processed_dir / "la_block_groups.geojson"
source_block_group_file = processed_dir / "la_block_groups_access_real.geojson"
option_file = processed_dir / "la_block_group_station_options_real.json"
station_file = processed_dir / "la_dcfc_stations_snapped.geojson"

with open(block_group_file, encoding="utf-8") as file:
    block_groups = json.load(file)
with open(source_block_group_file, encoding="utf-8") as file:
    source_block_groups = json.load(file)
with open(option_file, encoding="utf-8") as file:
    options = json.load(file)["by_block_group"]
with open(station_file, encoding="utf-8") as file:
    stations = json.load(file)

source_by_geoid = {str(feature["properties"]["GEOID"]): feature["properties"] for feature in source_block_groups["features"]}
ports_by_station = {
    str(feature["properties"]["ID"]): int(feature["properties"].get("EV DC Fast Count") or 0)
    for feature in stations["features"]
}

# First 2SFCA step: share each station's capacity among renter households in
# every block group that can reach that station within 15 minutes.
station_demand = {}
for geoid, reachable_stations in options.items():
    renter_households = float(source_by_geoid[geoid].get("renter_occupied_units") or 0)
    for station in reachable_stations:
        station_id = str(station["station_id"])
        station_demand[station_id] = station_demand.get(station_id, 0.0) + renter_households

station_ratio = {
    station_id: ports_by_station.get(station_id, 0) / demand if demand > 0 else 0.0
    for station_id, demand in station_demand.items()
}

# Second 2SFCA step: sum the station ratios accessible from each block group.
shared_supply = {
    geoid: 1000 * sum(station_ratio.get(str(station["station_id"]), 0.0) for station in reachable_stations)
    for geoid, reachable_stations in options.items()
}
valid_geoids = [
    geoid for geoid, properties in source_by_geoid.items()
    if properties.get("renter_percent") is not None
    and float(properties.get("renter_occupied_units") or 0) > 0
    and geoid in shared_supply
]
need_cuts = stats.quantiles([float(source_by_geoid[geoid]["renter_percent"]) for geoid in valid_geoids], n=3)
supply_cuts = stats.quantiles([shared_supply[geoid] for geoid in valid_geoids], n=3)


def tercile(value, cuts):
    if value < cuts[0]:
        return 0
    if value < cuts[1]:
        return 1
    return 2


priority_count = 0
for feature in block_groups["features"]:
    properties = feature["properties"]
    geoid = str(properties["GEOID"])
    source = source_by_geoid[geoid]
    renter_households = float(source.get("renter_occupied_units") or 0)
    valid = geoid in valid_geoids
    need_class = tercile(float(source["renter_percent"]), need_cuts) if valid else None
    supply_class = tercile(shared_supply[geoid], supply_cuts) if valid else None
    priority_gap = bool(valid and need_class == 2 and supply_class == 0)
    priority_count += int(priority_gap)
    properties.update({
        "renter_occupied_units": round(renter_households),
        "shared_supply_ports_per_1k_renter_hh": round(shared_supply.get(geoid, 0.0), 3) if valid else None,
        "need_class": need_class,
        "supply_class": supply_class,
        "need_supply_class": need_class * 3 + supply_class if valid else None,
        "priority_gap": priority_gap,
    })

block_groups.setdefault("metadata", {}).update({
    "primary_measure": "2SFCA shared reported DC fast ports per 1,000 renter households",
    "primary_threshold_minutes": 15,
    "need_variable": "2024 ACS renter-occupied housing share",
    "need_tercile_cuts_pct": [round(value, 2) for value in need_cuts],
    "supply_tercile_cuts_ports_per_1k_renter_hh": [round(value, 3) for value in supply_cuts],
    "priority_gap_definition": "High renter share and low 2SFCA shared supply",
})

with open(block_group_file, "w", encoding="utf-8") as file:
    json.dump(block_groups, file, ensure_ascii=False, separators=(",", ":"))

print("Block groups:", f"{len(block_groups['features']):,}")
print("Need tercile cuts:", [round(value, 2) for value in need_cuts])
print("Shared-supply tercile cuts:", [round(value, 3) for value in supply_cuts])
print("High-need / low-supply priority block groups:", f"{priority_count:,}")
print("Saved to:", block_group_file)
