import json
import statistics as st
from pathlib import Path

root = Path(__file__).resolve().parents[1]
proc = root / "data" / "processed"

tracts = json.loads((proc / "la_census_tracts_access_metrics.geojson").read_text())["features"]
stations = json.loads((proc / "la_dcfc_stations_snapped.geojson").read_text())["features"]
catchments = json.loads((proc / "station_catchments_15min.json").read_text())

t = {str(f["properties"]["GEOID"]): f["properties"] for f in tracts}
ports = {str(f["properties"]["ID"]): int(f["properties"]["EV DC Fast Count"] or 0) for f in stations}


def renters(g):
    return t[g].get("renter_occupied_units") or 0


# ---- step 1: supply-to-demand ratio per station ----------------------------
ratio = {}
for sid, entry in catchments.items():
    geoids = [str(g) for g in entry.get("tract_geoids", []) if str(g) in t]
    demand = sum(renters(g) for g in geoids)
    ratio[sid] = (ports.get(sid, 0) / demand) if demand > 0 else 0.0

# ---- step 2: sum ratios per tract ------------------------------------------
access = {g: 0.0 for g in t}
for sid, entry in catchments.items():
    for g in entry.get("tract_geoids", []):
        g = str(g)
        if g in access:
            access[g] += ratio[sid]

# ---- bivariate classes (terciles) ------------------------------------------
valid = [g for g in t if t[g].get("renter_percent") is not None and renters(g) > 0]
need_cut = st.quantiles([t[g]["renter_percent"] for g in valid], n=3)
supply_cut = st.quantiles([access[g] * 1000 for g in valid], n=3)


def tercile(x, cuts):
    return 0 if x < cuts[0] else (1 if x < cuts[1] else 2)


rows = []
for g, p in t.items():
    supply = access[g] * 1000
    ok = g in valid
    need_c = tercile(p["renter_percent"], need_cut) if ok else None
    sup_c = tercile(supply, supply_cut) if ok else None
    rows.append({
        "GEOID": g,
        "name": p.get("NAMELSAD"),
        "population": p.get("population"),
        "renter_households": p.get("renter_occupied_units"),
        "renter_percent": p.get("renter_percent"),
        "ports_15min": p.get("ports_15min"),
        "travel_time_min": p.get("travel_time_min"),
        "ports_per_1k_renter_hh": round(supply, 3) if ok else None,
        "need_class": need_c,      # 0 low, 1 mid, 2 high renter share
        "supply_class": sup_c,     # 0 low, 1 mid, 2 high adjusted supply
        "priority_gap": bool(ok and need_c == 2 and sup_c == 0),
    })

(proc / "la_tract_renter_supply.json").write_text(json.dumps(rows, indent=1))

# ---- summary numbers --------------------------------------------------------
def corr(xs, ys):
    return round(st.correlation(xs, ys), 3)


gap = [r for r in rows if r["priority_gap"]]
cells = {}
for r in rows:
    if r["need_class"] is None:
        continue
    k = f"need{r['need_class']}_supply{r['supply_class']}"
    c = cells.setdefault(k, {"tracts": 0, "population": 0})
    c["tracts"] += 1
    c["population"] += int(r["population"] or 0)

supplies = [access[g] * 1000 for g in valid]
summary = {
    "method": "2SFCA, 15-minute driving catchments, demand = renter-occupied households in City of LA tracts",
    "tracts_total": len(t),
    "tracts_with_value": len(valid),
    "renter_share_tercile_cuts_pct": [round(x, 1) for x in need_cut],
    "supply_tercile_cuts_ports_per_1k": [round(x, 2) for x in supply_cut],
    "supply_ports_per_1k": {
        "p10": round(st.quantiles(supplies, n=10)[0], 2),
        "median": round(st.median(supplies), 2),
        "p90": round(st.quantiles(supplies, n=10)[-1], 2),
    },
    "corr_renter_share_vs_raw_ports_15min": corr([t[g]["renter_percent"] for g in valid], [t[g]["ports_15min"] for g in valid]),
    "corr_renter_share_vs_adjusted_supply": corr([t[g]["renter_percent"] for g in valid], supplies),
    "priority_gap_tracts": len(gap),
    "priority_gap_population": int(sum(r["population"] or 0 for r in gap)),
    "priority_gap_renter_households": int(sum(r["renter_households"] or 0 for r in gap)),
    "bivariate_cells": cells,
    "top10_priority_gap": [
        {k: r[k] for k in ("GEOID", "name", "renter_percent", "ports_per_1k_renter_hh", "ports_15min", "travel_time_min", "population")}
        for r in sorted(gap, key=lambda r: r["ports_per_1k_renter_hh"])[:10]
    ],
}
(proc / "primary_summary.json").write_text(json.dumps(summary, indent=2))
print(json.dumps({k: v for k, v in summary.items() if k != "top10_priority_gap"}, indent=2))
