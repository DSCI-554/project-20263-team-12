"""Residential building layer (Member 3).

Joins OpenStreetMap residential building centroids to the populated City of Los Angeles
block groups and writes small, grid-chunked JSON files that the map loads only when the
viewer zooms in.

Input (not committed, see .gitignore):
  data/raw/osm_tiles/tile_*.json   Overpass "out center" results for residential building
                                   tags, downloaded in a 4x4 grid over the study area.
  data/processed/la_block_groups.geojson

Output:
  data/processed/residential_buildings/index.json        grid, chunk list, per-block-group counts
  data/processed/residential_buildings/c_<gx>_<gy>.json   [[lon, lat, type, block_group_index], ...]

Building type codes:
  0 single-family (house, detached, bungalow)
  1 attached (semidetached_house, terrace)
  2 multi-unit (apartments, dormitory)
  3 residential, unspecified

A building is a possible residential origin, not a verified household and not evidence
of EV ownership or home-charging access.

Requires shapely.   python scripts/prepare_residential_buildings.py
"""
import glob
import json
import math
from collections import defaultdict
from pathlib import Path

from shapely.geometry import Point, shape
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "osm_tiles"
BG_FILE = ROOT / "data" / "processed" / "la_block_groups.geojson"
OUT = ROOT / "data" / "processed" / "residential_buildings"

CELL_DEG = 0.04  # chunk size; about 4.4 km north-south, 3.7 km east-west in Los Angeles
TYPE_CODE = {
    "house": 0, "detached": 0, "bungalow": 0,
    "semidetached_house": 1, "terrace": 1,
    "apartments": 2, "dormitory": 2,
    "residential": 3,
}
TYPE_LABELS = ["Single-family", "Attached house", "Multi-unit", "Residential (unspecified)"]


def main():
    bg = json.loads(BG_FILE.read_text())
    features = bg["features"]
    geoms = [shape(f["geometry"]) for f in features]
    tree = STRtree(geoms)
    lon0 = min(g.bounds[0] for g in geoms)
    lat0 = min(g.bounds[1] for g in geoms)

    seen = set()
    raw_count = 0
    tiles = sorted(glob.glob(str(RAW / "tile_*.json")))
    bad_tiles = []
    chunks = defaultdict(list)
    per_bg = defaultdict(lambda: [0, 0, 0, 0])

    for path in tiles:
        try:
            elements = json.loads(Path(path).read_text())["elements"]
        except (KeyError, json.JSONDecodeError):
            bad_tiles.append(Path(path).name)
            continue
        for el in elements:
            if el.get("type") != "way" or el["id"] in seen or "center" not in el:
                continue
            seen.add(el["id"])
            raw_count += 1
            code = TYPE_CODE.get(el.get("tags", {}).get("building"))
            if code is None:
                continue
            lon, lat = el["center"]["lon"], el["center"]["lat"]
            pt = Point(lon, lat)
            hits = [int(i) for i in tree.query(pt) if geoms[int(i)].covers(pt)]
            if not hits:
                continue  # outside the populated City of Los Angeles block groups
            idx = hits[0]
            gx = math.floor((lon - lon0) / CELL_DEG)
            gy = math.floor((lat - lat0) / CELL_DEG)
            chunks[(gx, gy)].append([round(lon, 5), round(lat, 5), code, idx])
            per_bg[idx][code] += 1

    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("c_*.json"):
        old.unlink()
    chunk_list = []
    for (gx, gy), rows in sorted(chunks.items()):
        name = f"c_{gx}_{gy}.json"
        (OUT / name).write_text(json.dumps(rows, separators=(",", ":")))
        chunk_list.append({"gx": gx, "gy": gy, "file": name, "count": len(rows)})

    kept = sum(c["count"] for c in chunk_list)
    index = {
        "metadata": {
            "source": "OpenStreetMap contributors via Overpass API (ODbL 1.0)",
            "osm_building_tags": sorted(TYPE_CODE),
            "type_labels": TYPE_LABELS,
            "note": "Centroids of OSM ways tagged as residential buildings, kept only inside populated City of Los Angeles block groups. A building is a possible residential origin, not a verified household; routes still start from the block group's population-informed origin.",
            "raw_unique_ways": raw_count,
            "buildings_kept": kept,
            "tiles_read": len(tiles) - len(bad_tiles),
            "tiles_failed": bad_tiles,
            "cell_deg": CELL_DEG,
            "origin": [round(lon0, 5), round(lat0, 5)],
        },
        "chunks": chunk_list,
        # block-group feature index -> [single-family, attached, multi-unit, unspecified]
        "by_block_group": {features[i]["properties"]["GEOID"]: counts for i, counts in sorted(per_bg.items())},
    }
    (OUT / "index.json").write_text(json.dumps(index, separators=(",", ":")))
    print(f"tiles read {len(tiles) - len(bad_tiles)}/{len(tiles)} (failed: {bad_tiles})")
    print(f"unique residential ways {raw_count:,}; kept in populated block groups {kept:,}")
    print(f"chunks {len(chunk_list)}; block groups with buildings {len(per_bg):,}/{len(features):,}")


if __name__ == "__main__":
    main()
