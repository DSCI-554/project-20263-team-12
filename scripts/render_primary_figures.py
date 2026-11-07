"""Render Member 3 design-mock figures (bivariate map + raw-vs-adjusted scatter).

Used only to build the Figma placeholder for the pre-submission.
Requires: shapely, matplotlib.   python scripts/render_primary_figures.py OUT_DIR
"""
import json
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon as MplPolygon
from matplotlib.collections import PatchCollection
from shapely.geometry import shape

ROOT = Path(__file__).resolve().parents[1]
PROC = ROOT / "data" / "processed"
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "docs" / "member3"
OUT.mkdir(parents=True, exist_ok=True)

BG = "#070c16"
# rows = need class (renter share), cols = supply class (ports per 1k renter households)
BIVAR = [
    ["#2b3448", "#2c5f74", "#2f93ad"],
    ["#6e3a58", "#5c6379", "#4ba0b8"],
    ["#e5485e", "#c97c8d", "#bdb6da"],
]
NODATA = "#1b2232"

tracts = json.loads((PROC / "la_census_tracts_access_metrics.geojson").read_text())["features"]
rows = {r["GEOID"]: r for r in json.loads((PROC / "la_tract_renter_supply.json").read_text())}
boundary = json.loads((PROC / "la_city_boundary.geojson").read_text())["features"][0]


def polys(geom):
    g = shape(geom)
    return list(g.geoms) if g.geom_type == "MultiPolygon" else [g]


def draw_map(path, highlight_gap=False):
    fig = plt.figure(figsize=(9.4, 8.6), dpi=200)
    ax = fig.add_axes([0, 0, 1, 1])
    fig.patch.set_facecolor(BG)
    ax.set_facecolor(BG)
    patches, colors = [], []
    for f in tracts:
        r = rows[str(f["properties"]["GEOID"])]
        if r["need_class"] is None:
            c = NODATA
        else:
            c = BIVAR[r["need_class"]][r["supply_class"]]
            if highlight_gap and not r["priority_gap"]:
                c = "#1f2738"
        for p in polys(f["geometry"]):
            patches.append(MplPolygon(list(p.exterior.coords), closed=True))
            colors.append(c)
    ax.add_collection(PatchCollection(patches, facecolor=colors, edgecolor=BG, linewidth=0.25))
    for p in polys(boundary["geometry"]):
        xs, ys = p.exterior.xy
        ax.plot(xs, ys, color="#cbd5e1", linewidth=0.9, alpha=0.85)
    ax.set_aspect(1 / 0.827)  # cos(34 deg) for lon/lat
    ax.autoscale_view()
    x0, x1 = ax.get_xlim(); y0, y1 = ax.get_ylim()
    ax.set_xlim(x0 - 0.01, x1 + 0.01); ax.set_ylim(y0 - 0.01, y1 + 0.01)
    ax.axis("off")
    fig.savefig(path, facecolor=BG, bbox_inches="tight", pad_inches=0.05)
    plt.close(fig)


def draw_scatter(path):
    valid = [r for r in rows.values() if r["need_class"] is not None]
    fig, axes = plt.subplots(1, 2, figsize=(6.4, 2.6), dpi=200, sharex=True)
    fig.patch.set_facecolor("#0d1524")
    specs = [
        ("ports_15min", "Raw count: DC fast ports within 15 min", None),
        ("ports_per_1k_renter_hh", "Adjusted: ports per 1,000 renter households (log)", None),
    ]
    for ax, (key, title, col) in zip(axes, specs):
        ax.set_facecolor("#0d1524")
        base = [r for r in valid if not r["priority_gap"]]
        gap = [r for r in valid if r["priority_gap"]]
        ax.scatter([r["renter_percent"] for r in base], [r[key] for r in base], s=3, color="#64748b", alpha=0.5, linewidths=0)
        ax.scatter([r["renter_percent"] for r in gap], [r[key] for r in gap], s=4, color="#e5485e", alpha=0.95, linewidths=0)
        if key == "ports_per_1k_renter_hh":
            ax.set_yscale("log"); ax.set_ylim(0.3, 60)
        ax.set_title(title, color="#e2e8f0", fontsize=7.5, loc="left")
        ax.tick_params(colors="#94a3b8", labelsize=6)
        for s in ax.spines.values():
            s.set_color("#334155")
        ax.set_xlabel("Renter share (%)", color="#94a3b8", fontsize=6.5)
    fig.tight_layout(pad=0.6)
    fig.savefig(path, facecolor="#0d1524")
    plt.close(fig)


draw_map(OUT / "m3-bivariate-map.png")
draw_map(OUT / "m3-bivariate-map-gap.png", highlight_gap=True)
draw_scatter(OUT / "m3-raw-vs-adjusted.png")
print("written to", OUT)
