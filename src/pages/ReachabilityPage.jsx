import { useEffect, useMemo, useState } from 'react';
import ControlPanel from '../components/ControlPanel';
import ComparisonChart from '../components/ComparisonChart';
import DetailPanel from '../components/DetailPanel';
import MapView from '../components/MapView';
import NearbyPanel from '../components/NearbyPanel';
import { loadBlockGroupRoutes, loadReachabilityData } from '../lib/data';
import { DEFAULT_METRIC, METRICS } from '../lib/metrics';
import {
  allConnectorTokens,
  buildNearbyOptions,
} from '../lib/stations';

const INITIAL_LAYERS = {
  tracts: false,
  blockGroups: true,
  stations: true,
  routes: true,
  allRoutes: false,
  catchment: true,
  buildings: true,
};

export const INITIAL_FILTERS = {
  maxTravel: 15,
  minPorts: 0,
  connector: 'any',
  open24: false,
};

function median(values) {
  const v = values.filter((x) => x !== null && x !== undefined).sort((a, b) => a - b);
  if (!v.length) return 0;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

export default function ReachabilityPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState({ done: 0, total: 8 });
  const [metricId, setMetricId] = useState(DEFAULT_METRIC);
  const [layers, setLayers] = useState(INITIAL_LAYERS);
  const [selectedGEOID, setSelectedGEOID] = useState(null);
  const [selectedBlockGroupId, setSelectedBlockGroupId] = useState(null);
  const [selectedStationId, setSelectedStationId] = useState(null);
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [blockGroupRoutes, setBlockGroupRoutes] = useState([]);
  const [brushGeoids, setBrushGeoids] = useState(() => new Set());
  const [sort, setSort] = useState('nearest');
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  useEffect(() => {
    let alive = true;
    loadReachabilityData((done, total) => alive && setProgress({ done, total }))
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    if (!selectedBlockGroupId) {
      setBlockGroupRoutes([]);
      return () => { alive = false; };
    }
    setBlockGroupRoutes([]);
    loadBlockGroupRoutes(selectedBlockGroupId)
      .then((routes) => alive && setBlockGroupRoutes(routes))
      .catch(() => alive && setBlockGroupRoutes([]));
    return () => { alive = false; };
  }, [selectedBlockGroupId]);

  const metric = METRICS[metricId];

  const medians = useMemo(() => {
    if (!data) return { renter: 0, multifamily: 0, shared: 0 };
    const props = data.blockGroups.features.map((f) => f.properties);
    return {
      renter: median(props.map((p) => p.renter_percent)),
      multifamily: median(props.map((p) => p.multifamily_5plus_percent)),
      shared: median(props.map((p) => p.shared_supply_ports_per_1k_renter_hh)),
    };
  }, [data]);

  const selectedTract = data && selectedGEOID ? data.tractByGeoid.get(String(selectedGEOID)) : null;
  const selectedBlockGroup = data && selectedBlockGroupId
    ? data.blockGroupByGeoid.get(String(selectedBlockGroupId))
    : null;
  const selectedStation = data && selectedStationId ? data.stationById.get(String(selectedStationId)) : null;
  const selectedCandidateRoute = selectedStationId
    ? blockGroupRoutes.find((route) => String(route.properties.station_id) === String(selectedStationId)) ?? null
    : null;
  const catchment = data && selectedStationId ? data.catchmentByStation.get(String(selectedStationId)) : null;

  const blockGroupOptions = useMemo(() => {
    if (!data || !selectedBlockGroupId) return [];
    return data.optionsByBlockGroup.get(String(selectedBlockGroupId)) ?? [];
  }, [data, selectedBlockGroupId]);

  const nearbyRows = useMemo(() => {
    if (!data || !selectedBlockGroup) return [];
    // The option file stores straight-line distance; show the routed distance once the route shard loads.
    const routedMiles = new Map(blockGroupRoutes.map((r) => [String(r.properties.station_id), r.properties.distance_mi]));
    return buildNearbyOptions({
      options: blockGroupOptions,
      stationById: data.stationById,
      sort,
      filters,
    }).map((row) => {
      const routed = routedMiles.get(String(row.station_id));
      return routed === undefined
        ? { ...row, distance_kind: 'straight line' }
        : { ...row, distance_mi: routed, distance_kind: 'by road' };
    });
  }, [data, selectedBlockGroup, blockGroupOptions, sort, filters, blockGroupRoutes]);

  const candidateStationIds = useMemo(
    () => new Set(nearbyRows.map((row) => String(row.station_id))),
    [nearbyRows],
  );

  // A station that the filters remove from the list should not stay selected with its route drawn.
  useEffect(() => {
    if (selectedBlockGroupId && selectedStationId && !candidateStationIds.has(String(selectedStationId))) {
      setSelectedStationId(null);
    }
  }, [candidateStationIds, selectedBlockGroupId, selectedStationId]);

  const connectorOptions = useMemo(
    () => (data ? allConnectorTokens(data.stations.features) : []),
    [data],
  );

  const handleLayerChange = (key, value) => setLayers((prev) => ({ ...prev, [key]: value }));

  const handleSelectTract = (geoid) => {
    setSelectedGEOID(geoid);
    setSelectedBlockGroupId(null);
    setSelectedStationId(null);
    setLayers((prev) => ({ ...prev, routes: true }));
  };

  const handleSelectBlockGroup = (geoid, building = null) => {
    setSelectedBuilding(building);
    setSelectedBlockGroupId(geoid);
    setSelectedGEOID(null);
    setSelectedStationId(null);
    setFilters((prev) => ({ ...prev, maxTravel: 15 }));
    setLayers((prev) => ({ ...prev, routes: true }));
  };

  const handleSelectStation = (id) => {
    setSelectedStationId(id);
    setSelectedGEOID(null);
    setLayers((prev) => ({ ...prev, catchment: true }));
  };

  const handleSelectBuilding = (building) => {
    if (building?.geoid) handleSelectBlockGroup(building.geoid, building);
  };

  const handleReset = () => {
    setSelectedBuilding(null);
    setSelectedGEOID(null);
    setSelectedBlockGroupId(null);
    setSelectedStationId(null);
    setBrushGeoids(new Set());
  };

  if (error) {
    return (
      <div className="cr-center">
        <div className="alert alert-danger cr-alert" role="alert">
          <h6 className="alert-heading">Map data did not load</h6>
          <p className="mb-1">{error}</p>
          <p className="mb-0 small">
            Expected files under <code>public/data/</code>. Run <code>npm run copy-data</code> from the repository
            root, then reload.
          </p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="cr-center">
        <div className="cr-loader">
          <div className="spinner-border text-info" role="status" aria-hidden="true" />
          <div className="mt-3">
            Loading reachability data {progress.done}/{progress.total}
          </div>
          <div className="progress mt-2" style={{ width: '220px', height: '4px' }}>
            <div
              className="progress-bar bg-info"
              style={{ width: `${(progress.done / progress.total) * 100}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cr-workspace">
      <aside className="cr-col cr-col-left">
        <ControlPanel
          metricId={metricId}
          onMetricChange={setMetricId}
          layers={layers}
          onLayerChange={handleLayerChange}
          selectedGEOID={selectedGEOID}
          selectedBlockGroupId={selectedBlockGroupId}
          selectedStationId={selectedStationId}
          onReset={handleReset}
          summary={data.summary}
          blockGroupMeta={data.blockGroupMeta}
          buildingTotal={data.buildings?.metadata?.buildings_kept ?? null}
        />
      </aside>

      <main className="cr-col cr-col-map">
        <MapView
          data={data}
          metric={metric}
          showTracts={layers.tracts}
          showBlockGroups={layers.blockGroups}
          showStations={layers.stations}
          showRoutes={layers.routes}
          showAllRoutes={layers.allRoutes}
          showCatchment={layers.catchment}
          showBuildings={layers.buildings}
          selectedBuilding={selectedBuilding}
          onSelectBuilding={handleSelectBuilding}
          legendCuts={{
            need: data.blockGroupMeta.need_tercile_cuts_pct,
            supply: data.blockGroupMeta.supply_tercile_cuts_ports_per_1k_renter_hh,
          }}
          selectedGEOID={selectedGEOID}
          selectedBlockGroupId={selectedBlockGroupId}
          selectedStationId={selectedStationId}
          candidateStationIds={candidateStationIds}
          blockGroupRoutes={blockGroupRoutes}
          brushGeoids={brushGeoids}
          onSelectTract={handleSelectTract}
          onSelectBlockGroup={handleSelectBlockGroup}
          onSelectStation={handleSelectStation}
          onClearSelection={handleReset}
        />
      </main>

      <aside className="cr-col cr-col-right">
        {selectedBlockGroup ? (
          <NearbyPanel
            blockGroup={selectedBlockGroup}
            building={selectedBuilding}
            rows={nearbyRows}
            filters={filters}
            onFiltersChange={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
            sort={sort}
            onSortChange={setSort}
            selectedStationId={selectedStationId}
            onSelectStation={handleSelectStation}
            connectorOptions={connectorOptions}
            onClearFilters={() => setFilters(INITIAL_FILTERS)}
            onClearSelection={handleReset}
          />
        ) : null}
        <DetailPanel
          tract={selectedTract}
          blockGroup={selectedBlockGroup}
          buildingCounts={selectedBlockGroupId ? data.buildingCountsByGeoid.get(String(selectedBlockGroupId)) : null}
          hasBuildingData={Boolean(data.buildings)}
          station={selectedStation}
          route={selectedCandidateRoute}
          catchment={catchment}
          metric={metric}
          medians={medians}
          totalTracts={data.summary.blockGroups}
          onClear={handleReset}
        />
        <ComparisonChart
          features={data.blockGroups.features}
          selectedGEOID={selectedBlockGroupId}
          onSelectTract={handleSelectBlockGroup}
          brushGeoids={brushGeoids}
          onBrushChange={setBrushGeoids}
          onClearBrush={() => setBrushGeoids(new Set())}
          medians={medians}
        />
      </aside>
    </div>
  );
}
