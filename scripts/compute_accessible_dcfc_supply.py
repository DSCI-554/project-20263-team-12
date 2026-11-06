from pathlib import Path
import json
import geopandas as gpd
import networkx as nx
import osmnx as ox
import pandas as pd


project_root = Path(__file__).resolve().parents[1]

graph_file = (
    project_root
    / "data"
    / "cache"
    / "osmnx"
    / "la_drive_10mi.graphml"
)

origin_file = (
    project_root
    / "data"
    / "processed"
    / "la_tract_access_results.geojson"
)

station_file = (
    project_root
    / "data"
    / "processed"
    / "la_dcfc_stations_snapped.geojson"
)

tract_file = (
    project_root
    / "data"
    / "processed"
    / "la_census_tracts_access.geojson"
)

origin_output = (
    project_root
    / "data"
    / "processed"
    / "la_tract_access_metrics.geojson"
)

tract_output = (
    project_root
    / "data"
    / "processed"
    / "la_census_tracts_access_metrics.geojson"
)

catchment_output = (
    project_root
    / "data"
    / "processed"
    / "station_catchments_15min.json"
)


thresholds_minutes = [5, 10, 15]
max_seconds = max(thresholds_minutes) * 60


print("Loading road network...")

graph = ox.io.load_graphml(graph_file)

origins = gpd.read_file(origin_file)
stations = gpd.read_file(station_file)
tracts = gpd.read_file(tract_file)


# Convert road-node IDs from GeoJSON strings to integers.
origins["road_node"] = (
    origins["road_node_id"]
    .astype(str)
    .astype(int)
)

stations["road_node"] = (
    stations["road_node_id"]
    .astype(str)
    .astype(int)
)


# Convert the original AFDC port-count column to numeric.
stations["EV DC Fast Count"] = pd.to_numeric(
    stations["EV DC Fast Count"],
    errors="coerce",
).fillna(0)


if origins["GEOID"].duplicated().any():
    raise ValueError(
        "Duplicate origin GEOIDs found"
    )

if origins["road_node"].duplicated().any():
    print(
        "Warning: multiple tract origins share "
        "a road node"
    )


# Aggregate physical stations connected to the same road-network node.
station_nodes = (
    stations
    .groupby("road_node")
    .agg(
        station_count=(
            "ID",
            "nunique",
        ),
        dcfc_ports=(
            "EV DC Fast Count",
            "sum",
        ),
    )
)


origin_node_to_geoid = dict(
    zip(
        origins["road_node"],
        origins["GEOID"],
    )
)

origin_node_set = set(
    origin_node_to_geoid.keys()
)


# Initialize accessibility metrics for every tract.
metrics = {}

for geoid in origins["GEOID"]:
    metrics[geoid] = {}

    for minutes in thresholds_minutes:
        metrics[geoid][
            f"stations_{minutes}min"
        ] = 0

        metrics[geoid][
            f"ports_{minutes}min"
        ] = 0


# Store the 15-minute tract catchment associated with each station road node.
catchments_by_node = {}


# Reverse the directed road network.
reverse_graph = graph.reverse(copy=False)

total_station_nodes = len(station_nodes)

print(
    "Calculating accessibility from",
    f"{total_station_nodes:,}",
    "station road nodes...",
)


for index, (
    station_node,
    station_values,
) in enumerate(
    station_nodes.iterrows(),
    start=1,
):
    station_node = int(station_node)

    distances = (
        nx.single_source_dijkstra_path_length(
            reverse_graph,
            station_node,
            cutoff=max_seconds,
            weight="travel_time",
        )
    )

    reached_origin_nodes = (
        origin_node_set.intersection(
            distances.keys()
        )
    )


    # Save this station node's 15-minute catchment.
    catchments_by_node[station_node] = sorted(
        origin_node_to_geoid[origin_node]
        for origin_node
        in reached_origin_nodes
        if distances[origin_node]
        <= max_seconds
    )


    # Add supply from this station node to each reachable tract.
    for origin_node in reached_origin_nodes:
        seconds = distances[origin_node]

        geoid = origin_node_to_geoid[
            origin_node
        ]

        for minutes in thresholds_minutes:
            if seconds <= minutes * 60:
                metrics[geoid][
                    f"stations_{minutes}min"
                ] += int(
                    station_values[
                        "station_count"
                    ]
                )

                metrics[geoid][
                    f"ports_{minutes}min"
                ] += int(
                    station_values[
                        "dcfc_ports"
                    ]
                )


    if (
        index % 25 == 0
        or index == total_station_nodes
    ):
        print(
            f"Processed {index:,} / "
            f"{total_station_nodes:,} "
            "station nodes"
        )


# Convert the accessibility dictionary into a table.
metrics_df = pd.DataFrame.from_dict(
    metrics,
    orient="index",
)

metrics_df.index.name = "GEOID"
metrics_df = metrics_df.reset_index()


# Merge metrics onto the tract origin points.
origins_metrics = origins.merge(
    metrics_df,
    on="GEOID",
    how="left",
    validate="one_to_one",
)


# Merge metrics onto the tract polygons.
tracts_metrics = tracts.merge(
    metrics_df,
    on="GEOID",
    how="left",
    validate="one_to_one",
)


origins_metrics.to_file(
    origin_output,
    driver="GeoJSON",
)

tracts_metrics.to_file(
    tract_output,
    driver="GeoJSON",
)


# Create a 15-minute catchment lookup for every individual charging station.
station_catchments = {}

for _, station in stations.iterrows():
    station_id = str(station["ID"])
    road_node = int(station["road_node"])

    station_name = station.get(
        "Station Name",
        "",
    )

    if pd.isna(station_name):
        station_name = ""

    station_catchments[station_id] = {
        "station_name": str(
            station_name
        ),
        "road_node_id": str(
            road_node
        ),
        "tract_geoids": (
            catchments_by_node.get(
                road_node,
                [],
            )
        ),
    }


with catchment_output.open(
    "w",
    encoding="utf-8",
) as file:
    json.dump(
        station_catchments,
        file,
        indent=2,
        ensure_ascii=False,
    )


print("\nACCESSIBILITY SUMMARY")

for minutes in thresholds_minutes:
    station_column = (
        f"stations_{minutes}min"
    )

    port_column = (
        f"ports_{minutes}min"
    )

    print(f"\nWithin {minutes} minutes:")

    print(
        "  Stations:",
        "min",
        int(
            metrics_df[
                station_column
            ].min()
        ),
        "| median",
        int(
            metrics_df[
                station_column
            ].median()
        ),
        "| max",
        int(
            metrics_df[
                station_column
            ].max()
        ),
    )

    print(
        "  Ports:",
        "min",
        int(
            metrics_df[
                port_column
            ].min()
        ),
        "| median",
        int(
            metrics_df[
                port_column
            ].median()
        ),
        "| max",
        int(
            metrics_df[
                port_column
            ].max()
        ),
    )


if metrics_df["stations_15min"].min() < 1:
    raise ValueError(
        "At least one tract has no station "
        "within 15 minutes. This is inconsistent "
        "with the nearest-station results."
    )


if len(station_catchments) != len(stations):
    raise ValueError(
        "Station catchment count does not match "
        "station count"
    )


empty_catchments = sum(
    len(value["tract_geoids"]) == 0
    for value
    in station_catchments.values()
)


print("\nCATCHMENT SUMMARY")

print(
    "Stations with catchments:",
    f"{len(station_catchments):,}",
)

print(
    "Stations with no LA tract "
    "in their 15-minute catchment:",
    f"{empty_catchments:,}",
)


print("\nSaved:")
print(origin_output)
print(tract_output)
print(catchment_output)