import { loadBuildingIndex } from './buildings';

const BASE = import.meta.env.BASE_URL;

export const FILES = {
  tracts: 'la_census_tracts_access_metrics.geojson',
  blockGroups: 'la_block_groups.geojson',
  blockGroupOptions: 'la_block_group_station_options.json',
  stations: 'la_dcfc_stations_snapped.geojson',
  routes: 'la_tract_nearest_dcfc_routes.geojson',
  catchments: 'station_catchments_15min.json',
  boundary: 'la_city_boundary.geojson',
};

const routeShardCache = new Map();

export async function loadBlockGroupRoutes(geoid) {
  const shard = Number(geoid) % 32;
  if (!routeShardCache.has(shard)) {
    const file = `la_block_group_routes_${String(shard).padStart(2, '0')}.geojson`;
    routeShardCache.set(shard, getJson(file));
  }
  const collection = await routeShardCache.get(shard);
  return collection.features
    .filter((feature) => String(feature.properties.block_group) === String(geoid))
    .sort((a, b) => a.properties.rank - b.properties.rank);
}

export const dataUrl = (file) => `${BASE}data/${file}`;

async function getJson(file) {
  const res = await fetch(dataUrl(file));
  if (!res.ok) throw new Error(`Could not load ${file} (HTTP ${res.status})`);
  return res.json();
}

export async function loadReachabilityData(onProgress = () => {}) {
  const entries = Object.entries(FILES);
  let done = 0;
  const buildingsPromise = loadBuildingIndex();
  const results = await Promise.all(
    entries.map(async ([key, file]) => {
      const json = await getJson(file);
      done += 1;
      onProgress(done, entries.length);
      return [key, json];
    }),
  );
  const data = Object.fromEntries(results);

  const routesByGeoid = new Map();
  data.routes.features.forEach((f) => {
    routesByGeoid.set(String(f.properties.GEOID), f);
  });

  const stationById = new Map();
  data.stations.features.forEach((f) => {
    stationById.set(String(f.properties.ID), f);
  });

  const tractByGeoid = new Map();
  data.tracts.features.forEach((f) => {
    tractByGeoid.set(String(f.properties.GEOID), f);
  });

  const blockGroupByGeoid = new Map();
  data.blockGroups.features.forEach((f) => {
    blockGroupByGeoid.set(String(f.properties.GEOID), f);
  });

  const catchmentByStation = new Map();
  Object.entries(data.catchments.by_station ?? {}).forEach(([id, entry]) => {
    const blockGroupSet = new Set(
      (entry.block_group_indices ?? [])
        .map((index) => data.blockGroups.features[index]?.properties?.GEOID)
        .filter(Boolean)
        .map(String),
    );
    catchmentByStation.set(String(id), { ...entry, blockGroupSet });
  });

  const optionsByBlockGroup = new Map();
  Object.entries(data.blockGroupOptions.by_block_group ?? {}).forEach(([geoid, list]) => {
    optionsByBlockGroup.set(String(geoid), list);
  });

  const buildings = await buildingsPromise;

  return {
    ...data,
    buildings,
    buildingCountsByGeoid: new Map(Object.entries(buildings?.by_block_group ?? {})),
    routesByGeoid,
    catchmentByStation,
    stationById,
    tractByGeoid,
    blockGroupByGeoid,
    optionsByBlockGroup,
    blockGroupMeta: data.blockGroups.metadata ?? {},
    optionMeta: data.blockGroupOptions.metadata ?? {},
    summary: {
      tracts: data.tracts.features.length,
      blockGroups: data.blockGroups.features.length,
      stations: data.stations.features.length,
      catchments: catchmentByStation.size,
      emptyCatchments: [...catchmentByStation.values()].filter((c) => c.blockGroupSet.size === 0).length,
      routes: data.routes.features.length,
    },
  };
}
