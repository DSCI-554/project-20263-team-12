from pathlib import Path

import certifi
import geopandas as gpd
import osmnx as ox


PROJECT_ROOT = Path(__file__).resolve().parents[1]

CITY_FILE = (
    PROJECT_ROOT
    / "data"
    / "processed"
    / "la_city_boundary.geojson"
)

CACHE_DIR = (
    PROJECT_ROOT
    / "data"
    / "cache"
    / "osmnx"
)

GRAPH_FILE = CACHE_DIR / "la_drive_10mi.graphml"

CACHE_DIR.mkdir(parents=True, exist_ok=True)


# Configure OSMnx downloads.
ox.settings.use_cache = True
ox.settings.cache_folder = CACHE_DIR / "http"
ox.settings.requests_timeout = 600
ox.settings.requests_kwargs = {
    "verify": certifi.where()
}
ox.settings.log_console = True
ox.settings.overpass_url = (
    "https://lz4.overpass-api.de/api"
)
ox.settings.max_query_area_size = 500_000_000


city = gpd.read_file(CITY_FILE)

if city.crs is None:
    raise ValueError("Los Angeles city boundary has no CRS")


# Buffer in a projected CRS so 10 miles is measured correctly.
city_utm = city.to_crs("EPSG:32611")

BUFFER_METERS = 16093.44

buffer_geometry_utm = (
    city_utm.geometry
    .buffer(BUFFER_METERS)
    .union_all()
)

buffer_polygon = gpd.GeoSeries(
    [buffer_geometry_utm],
    crs="EPSG:32611",
).to_crs("EPSG:4326").iloc[0]


print("Downloading driving network for LA 10-mile buffer...")
print("This can take several minutes.")

graph = ox.graph.graph_from_polygon(
    buffer_polygon,
    network_type="drive",
    simplify=True,
    retain_all=False,
    truncate_by_edge=True,
)


print("Adding estimated free-flow road speeds...")

graph = ox.routing.add_edge_speeds(
    graph,
    fallback=40,
)

graph = ox.routing.add_edge_travel_times(
    graph
)


node_count = graph.number_of_nodes()
edge_count = graph.number_of_edges()

missing_speed = sum(
    data.get("speed_kph") is None
    for _, _, _, data in graph.edges(
        keys=True,
        data=True,
    )
)

missing_travel_time = sum(
    data.get("travel_time") is None
    for _, _, _, data in graph.edges(
        keys=True,
        data=True,
    )
)

print(f"Road nodes: {node_count:,}")
print(f"Road edges: {edge_count:,}")
print(f"Edges missing speed: {missing_speed:,}")
print(
    "Edges missing travel time:",
    f"{missing_travel_time:,}",
)


ox.io.save_graphml(
    graph,
    filepath=GRAPH_FILE,
)

print(f"Saved road network to: {GRAPH_FILE}")