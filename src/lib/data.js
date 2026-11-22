const BASE = import.meta.env.BASE_URL;

export const FILES = {
  tracts: 'la_census_tracts_access_metrics.geojson',
  blockGroups: 'la_block_groups.geojson',
  blockGroupOptions: 'la_block_group_station_options.json',
  blockGroupRoutes: 'la_block_group_routes.geojson',
  stations: 'la_dcfc_stations_snapped.geojson',
  routes: 'la_tract_nearest_dcfc_routes.geojson',
  catchments: 'station_catchments_15min.json',
  boundary: 'la_city_boundary.geojson',
};

export const dataUrl = (file) => `${BASE}data/${file}`;

async function getJson(file) {
  const res = await fetch(dataUrl(file));
  if (!res.ok) throw new Error(`Could not load ${file} (HTTP ${res.status})`);
  return res.json();
}

export async function loadReachabilityData(onProgress = () => {}) {
  const entries = Object.entries(FILES);
  let done = 0;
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

  const catchmentByStation = new Map();
  Object.entries(data.catchments).forEach(([id, entry]) => {
    catchmentByStation.set(String(id), {
      ...entry,
      tractSet: new Set((entry.tract_geoids ?? []).map(String)),
    });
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

  const optionsByBlockGroup = new Map();
  Object.entries(data.blockGroupOptions.by_block_group ?? {}).forEach(([geoid, list]) => {
    optionsByBlockGroup.set(String(geoid), list);
  });

  const blockGroupRoutesByGeoid = new Map();
  data.blockGroupRoutes.features.forEach((feature) => {
    const geoid = String(feature.properties.block_group);
    if (!blockGroupRoutesByGeoid.has(geoid)) blockGroupRoutesByGeoid.set(geoid, []);
    blockGroupRoutesByGeoid.get(geoid).push(feature);
  });
  blockGroupRoutesByGeoid.forEach((list) => {
    list.sort((a, b) => a.properties.travel_time_min - b.properties.travel_time_min);
  });

  return {
    ...data,
    routesByGeoid,
    catchmentByStation,
    stationById,
    tractByGeoid,
    blockGroupByGeoid,
    optionsByBlockGroup,
    blockGroupRoutesByGeoid,
    blockGroupMeta: data.blockGroups.metadata ?? {},
    optionMeta: data.blockGroupOptions.metadata ?? {},
    summary: {
      tracts: data.tracts.features.length,
      blockGroups: data.blockGroups.features.length,
      stations: data.stations.features.length,
      catchments: catchmentByStation.size,
      emptyCatchments: [...catchmentByStation.values()].filter((c) => c.tractSet.size === 0).length,
      routes: data.routes.features.length,
    },
  };
}
