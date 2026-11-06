import { METRIC_LIST } from '../lib/metrics';

function Switch({ id, label, checked, onChange, disabled, hint }) {
  return (
    <div className="form-check form-switch cr-switch">
      <input
        className="form-check-input"
        type="checkbox"
        role="switch"
        id={id}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      <label className="form-check-label" htmlFor={id}>
        {label}
        {hint ? <span className="cr-hint">{hint}</span> : null}
      </label>
    </div>
  );
}

export default function ControlPanel({
  metricId,
  onMetricChange,
  layers,
  onLayerChange,
  selectedGEOID,
  selectedStationId,
  onReset,
  summary,
}) {
  const groups = ['Access', 'Demand context'];

  return (
    <div className="cr-controls">
      <div className="cr-section-title">Measure</div>
      <select
        className="form-select form-select-sm cr-select"
        value={metricId}
        onChange={(e) => onMetricChange(e.target.value)}
        aria-label="Choropleth measure"
      >
        {groups.map((group) => (
          <optgroup key={group} label={group}>
            {METRIC_LIST.filter((m) => m.group === group).map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <p className="cr-control-note">
        Driving · 15-minute threshold · DC fast charging · City of Los Angeles census tracts
      </p>

      <div className="cr-section-title mt-3">Layers</div>
      <Switch
        id="layer-choropleth"
        label="Tract choropleth"
        checked={layers.choropleth}
        onChange={(v) => onLayerChange('choropleth', v)}
      />
      <Switch
        id="layer-stations"
        label="DCFC stations"
        hint=" · 404"
        checked={layers.stations}
        onChange={(v) => onLayerChange('stations', v)}
      />
      <Switch
        id="layer-routes"
        label="Route layer"
        hint={selectedGEOID ? ' · selected tract' : ' · click a tract'}
        checked={layers.routes}
        onChange={(v) => onLayerChange('routes', v)}
      />
      <Switch
        id="layer-all-routes"
        label={`All ${summary.routes.toLocaleString()} routes (faint)`}
        checked={layers.allRoutes}
        onChange={(v) => onLayerChange('allRoutes', v)}
        disabled={!layers.routes}
      />
      <Switch
        id="layer-catchment"
        label="Station catchment (15 min)"
        hint={selectedStationId ? ' · selected station' : ' · click a station'}
        checked={layers.catchment}
        onChange={(v) => onLayerChange('catchment', v)}
      />
      <p className="cr-hint-block">
        A catchment holds every tract that can drive to the station within 15 minutes, so it can reach far beyond
        the station's neighbourhood.
      </p>

      <button type="button" className="btn btn-sm btn-outline-light w-100 mt-3" onClick={onReset}>
        Reset selection
      </button>

      <div className="cr-data-note">
        <div>
          <strong>{summary.tracts.toLocaleString()}</strong> tracts
        </div>
        <div>
          <strong>{summary.stations.toLocaleString()}</strong> stations
        </div>
        <div>
          <strong>{summary.catchments.toLocaleString()}</strong> catchments
        </div>
      </div>
      <p className="cr-control-note">
        Free-flow drive times, no real-time traffic. A port reachable from several tracts is counted in each
        tract, so do not sum accessible ports across tracts.
      </p>
    </div>
  );
}
