"""Primary-challenge evidence (Member 3): raw reachable ports vs. 2SFCA shared supply.

Reproduces the comparison reported in the paper from the block-group file the dashboard uses.
Raw supply = reported DC fast ports reachable within 15 minutes (each port counted once for every
block group that reaches it). Shared supply = 2SFCA ports per 1,000 renter households.
Both are classified into terciles and crossed with the same renter-share terciles.

Standard library only.   python scripts/compare_raw_vs_shared.py
"""
import json
import statistics as st
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BG = ROOT / "data" / "processed" / "la_block_groups.geojson"
OUT = ROOT / "data" / "processed" / "primary_raw_vs_shared.json"


def pearson(xs, ys):
    mx, my = st.fmean(xs), st.fmean(ys)
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    sxx = sum((x - mx) ** 2 for x in xs)
    syy = sum((y - my) ** 2 for y in ys)
    return sxy / (sxx * syy) ** 0.5


def tercile(value, cuts):
    return 0 if value < cuts[0] else 1 if value < cuts[1] else 2


def main():
    rows = [f["properties"] for f in json.loads(BG.read_text())["features"]]
    valid = [p for p in rows if p.get("need_class") is not None and p.get("shared_supply_ports_per_1k_renter_hh") is not None]
    renter = [p["renter_percent"] for p in valid]
    raw = [p["ports_15min"] for p in valid]
    shared = [p["shared_supply_ports_per_1k_renter_hh"] for p in valid]

    raw_cuts = st.quantiles(raw, n=3)
    raw_gap = [p for p in valid if p["need_class"] == 2 and tercile(p["ports_15min"], raw_cuts) == 0]
    shared_gap = [p for p in valid if p["priority_gap"]]
    raw_ids = {p["GEOID"] for p in raw_gap}
    shared_ids = {p["GEOID"] for p in shared_gap}

    med_raw, med_shared = st.median(raw), st.median(shared)
    ordered = sorted(valid, key=lambda p: p["renter_percent"])
    n = len(ordered)
    quintiles = []
    for q in range(5):
        part = ordered[q * n // 5:(q + 1) * n // 5]
        quintiles.append({
            "renter_share_range": [round(part[0]["renter_percent"], 1), round(part[-1]["renter_percent"], 1)],
            "raw_median_over_city": round(st.median(p["ports_15min"] for p in part) / med_raw, 2),
            "shared_median_over_city": round(st.median(p["shared_supply_ports_per_1k_renter_hh"] for p in part) / med_shared, 2),
        })

    result = {
        "block_groups_classified": len(valid),
        "block_groups_without_renter_data": len(rows) - len(valid),
        "r_renter_share_vs_raw_ports": round(pearson(renter, raw), 2),
        "r_renter_share_vs_shared_supply": round(pearson(renter, shared), 2),
        "city_median_raw_ports_15min": med_raw,
        "city_median_shared_per_1k_renter_hh": round(med_shared, 2),
        "high_need_low_supply_raw": len(raw_gap),
        "high_need_low_supply_shared": len(shared_gap),
        "shared_gap_population": sum(p["population"] for p in shared_gap),
        "shared_gap_renter_households": sum(p["renter_occupied_units"] for p in shared_gap),
        "shared_gap_also_raw_gap": len(raw_ids & shared_ids),
        "shared_gap_hidden_by_raw": len(shared_ids - raw_ids),
        "top_vs_bottom_quintile_raw": round(quintiles[-1]["raw_median_over_city"] / quintiles[0]["raw_median_over_city"], 1),
        "top_vs_bottom_quintile_shared": round(quintiles[-1]["shared_median_over_city"] / quintiles[0]["shared_median_over_city"], 1),
        "renter_share_quintiles": quintiles,
    }
    OUT.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
