"""Numbers for the Design/Implementation and Reachability Results sections.

Reads only the web-facing processed files, so the figures quoted in the paper can be
re-derived from exactly what the deployed map shows.

Usage:  python scripts/member2_paper_stats.py
"""
import json
import math
import statistics as st
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROC = ROOT / "data" / "processed"


def load(name):
    with open(PROC / name, encoding="utf-8") as fh:
        return json.load(fh)


tracts = load("la_census_tracts_access_metrics.geojson")["features"]
stations = load("la_dcfc_stations_snapped.geojson")["features"]
routes = load("la_tract_nearest_dcfc_routes.geojson")["features"]
catchments = load("station_catchments_15min.json")

props = [f["properties"] for f in tracts]


def col(key):
    return [p[key] for p in props if p.get(key) is not None]


def pct(values, q):
    values = sorted(values)
    idx = min(len(values) - 1, max(0, int(round(q * (len(values) - 1)))))
    return values[idx]


def pearson(xs, ys):
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    dx = math.sqrt(sum((x - mx) ** 2 for x in xs))
    dy = math.sqrt(sum((y - my) ** 2 for y in ys))
    return num / (dx * dy)


travel = col("travel_time_min")
ports15 = col("ports_15min")
pairs_renter = [(p["travel_time_min"], p["renter_percent"]) for p in props
                if p.get("travel_time_min") is not None and p.get("renter_percent") is not None]
pairs_mf = [(p["travel_time_min"], p["multifamily_5plus_percent"]) for p in props
            if p.get("travel_time_min") is not None and p.get("multifamily_5plus_percent") is not None]

cutoff = pct(travel, 0.9)
slow = [p for p in props if p["travel_time_min"] >= cutoff]
fast = [p for p in props if p["travel_time_min"] <= pct(travel, 0.1)]

catch_sizes = [len(v["tract_geoids"]) for v in catchments.values()]
empty = [(k, v["station_name"]) for k, v in catchments.items() if not v["tract_geoids"]]
ports_of_stations = [f["properties"]["EV DC Fast Count"] for f in stations]

networks = {}
for f in stations:
    networks[f["properties"]["EV Network"]] = networks.get(f["properties"]["EV Network"], 0) + 1

stats = {
    "tracts": len(tracts),
    "route_geometries": len(routes),
    "tracts_without_route_geometry": len(tracts) - len(routes),
    "stations": len(stations),
    "total_dc_fast_ports": sum(ports_of_stations),
    "median_ports_per_station": st.median(ports_of_stations),
    "travel_time_min": {
        "median": round(st.median(travel), 2),
        "p90": round(pct(travel, 0.9), 2),
        "max": round(max(travel), 2),
        "share_within_3": round(sum(1 for v in travel if v <= 3) / len(travel), 3),
        "share_within_5": round(sum(1 for v in travel if v <= 5) / len(travel), 3),
        "share_over_10": round(sum(1 for v in travel if v > 10) / len(travel), 3),
    },
    "ports_15min": {
        "min": min(ports15),
        "median": round(st.median(ports15), 1),
        "max": max(ports15),
        "ratio_max_min": round(max(ports15) / min(ports15), 1),
    },
    "correlation": {
        "travel_vs_renter": {"r": round(pearson([a for a, _ in pairs_renter], [b for _, b in pairs_renter]), 3),
                             "n": len(pairs_renter)},
        "travel_vs_multifamily": {"r": round(pearson([a for a, _ in pairs_mf], [b for _, b in pairs_mf]), 3),
                                  "n": len(pairs_mf)},
    },
    "slowest_decile": {
        "cutoff_min": round(cutoff, 2),
        "mean_renter_share": round(st.mean(p["renter_percent"] for p in slow if p.get("renter_percent") is not None), 1),
        "mean_multifamily_share": round(st.mean(p["multifamily_5plus_percent"] for p in slow if p.get("multifamily_5plus_percent") is not None), 1),
        "tracts": len(slow),
    },
    "fastest_decile": {
        "mean_renter_share": round(st.mean(p["renter_percent"] for p in fast if p.get("renter_percent") is not None), 1),
        "mean_multifamily_share": round(st.mean(p["multifamily_5plus_percent"] for p in fast if p.get("multifamily_5plus_percent") is not None), 1),
        "tracts": len(fast),
    },
    "catchments": {
        "entries": len(catchments),
        "median_tracts_served": st.median(catch_sizes),
        "max_tracts_served": max(catch_sizes),
        "empty": [{"id": k, "name": v} for k, v in empty],
    },
    "route_distance_mi": {
        "median": round(st.median(col("route_distance_mi")), 2),
        "max": round(max(col("route_distance_mi")), 2),
    },
    "networks": dict(sorted(networks.items(), key=lambda kv: -kv[1])[:6]),
}

out = ROOT / "docs" / "member2_stats.json"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(stats, indent=2), encoding="utf-8")
print(json.dumps(stats, indent=2))
print(f"\nwritten to {out}")
