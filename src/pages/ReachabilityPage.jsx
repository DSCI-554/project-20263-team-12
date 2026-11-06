import { useEffect, useMemo, useState } from 'react';
import ControlPanel from '../components/ControlPanel';
import ComparisonChart from '../components/ComparisonChart';
import DetailPanel from '../components/DetailPanel';
import Legend from '../components/Legend';
import MapView from '../components/MapView';
import { loadReachabilityData } from '../lib/data';
import { DEFAULT_METRIC, METRICS } from '../lib/metrics';

const INITIAL_LAYERS = {
  choropleth: true,
  stations: true,
  routes: true,
  allRoutes: false,
  catchment: true,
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
  const [progress, setProgress] = useState({ done: 0, total: 5 });
  const [metricId, setMetricId] = useState(DEFAULT_METRIC);
  const [layers, setLayers] = useState(INITIAL_LAYERS);
  const [selectedGEOID, setSelectedGEOID] = useState(null);
  const [selectedStationId, setSelectedStationId] = useState(null);
  const [brushGeoids, setBrushGeoids] = useState(() => new Set());

  useEffect(() => {
    let alive = true;
    loadReachabilityData((done, total) => alive && setProgress({ done, total }))
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, []);

  const metric = METRICS[metricId];

  const medians = useMemo(() => {
    if (!data) return { renter: 0, multifamily: 0 };
    const props = data.tracts.features.map((f) => f.properties);
    return {
      renter: median(props.map((p) => p.renter_percent)),
      multifamily: median(props.map((p) => p.multifamily_5plus_percent)),
    };
  }, [data]);

  const selectedTract = data && selectedGEOID ? data.tractByGeoid.get(String(selectedGEOID)) : null;
  const selectedStation = data && selectedStationId ? data.stationById.get(String(selectedStationId)) : null;
  const catchment = data && selectedStationId ? data.catchmentByStation.get(String(selectedStationId)) : null;

  const handleLayerChange = (key, value) => setLayers((prev) => ({ ...prev, [key]: value }));

  const handleSelectTract = (geoid) => {
    setSelectedGEOID(geoid);
    setSelectedStationId(null);
    setLayers((prev) => ({ ...prev, routes: true }));
  };

  const handleSelectStation = (id) => {
    setSelectedStationId(id);
    setSelectedGEOID(null);
    setLayers((prev) => ({ ...prev, catchment: true }));
  };

  const handleReset = () => {
    setSelectedGEOID(null);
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
          selectedStationId={selectedStationId}
          onReset={handleReset}
          summary={data.summary}
        />
        <Legend metric={metric} />
      </aside>

      <main className="cr-col cr-col-map">
        <MapView
          data={data}
          metric={metric}
          showChoropleth={layers.choropleth}
          showStations={layers.stations}
          showRoutes={layers.routes}
          showAllRoutes={layers.allRoutes}
          showCatchment={layers.catchment}
          selectedGEOID={selectedGEOID}
          selectedStationId={selectedStationId}
          brushGeoids={brushGeoids}
          onSelectTract={handleSelectTract}
          onSelectStation={handleSelectStation}
          onClearSelection={handleReset}
        />
      </main>

      <aside className="cr-col cr-col-right">
        <DetailPanel
          tract={selectedTract}
          station={selectedStation}
          catchment={catchment}
          metric={metric}
          medians={medians}
          totalTracts={data.summary.tracts}
          onClear={handleReset}
        />
        <ComparisonChart
          features={data.tracts.features}
          selectedGEOID={selectedGEOID}
          onSelectTract={handleSelectTract}
          brushGeoids={brushGeoids}
          onBrushChange={setBrushGeoids}
          onClearBrush={() => setBrushGeoids(new Set())}
          medians={medians}
        />
      </aside>
    </div>
  );
}
