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
  selectedBlockGroupId,
  selectedStationId,
  onReset,
  summary,
  blockGroupMeta,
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
        Driving · 15-minute threshold · DC fast charging · City of Los Angeles census block groups
      </p>

      <div className="cr-section-title mt-3">Layers</div>
      <Switch
        id="layer-tracts"
        label={`Tract choropleth (${summary.tracts.toLocaleString()})`}
        checked={layers.tracts}
        onChange={(v) => onLayerChange('tracts', v)}
      />
      <Switch
        id="layer-block-groups"
        label="Block-group choropleth"
        hint=" · Tract 2134.01"
        checked={layers.blockGroups}
        onChange={(v) => onLayerChange('blockGroups', v)}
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
        hint={selectedBlockGroupId ? ' · 5 nearest DCFC routes' : selectedGEOID ? ' · selected tract' : ' · click a block group'}
        checked={layers.routes}
        onChange={(v) => onLayerChange('routes', v)}
      />
      <Switch
        id="layer-all-routes"
        label={`All ${summary.routes.toLocaleString()} tract routes (green)`}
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
          <strong>{summary.blockGroups.toLocaleString()}</strong> block groups
        </div>
        <div>
          <strong>{summary.tracts.toLocaleString()}</strong> tracts
        </div>
        <div>
          <strong>{summary.stations.toLocaleString()}</strong> stations
        </div>
      </div>
      <p className="cr-control-note">
        The eight block groups are synthetic: no block-group source data were available, so Census Tract
        2134.01 was subdivided and its ACS counts apportioned by area. Drive times for block groups are
        straight-line estimates, not routed, and are disclosed in the map legend.
      </p>
      <p className="cr-control-note">
        Free-flow drive times, no real-time traffic. A port reachable from several tracts is counted in each
        tract, so do not sum accessible ports across tracts.
      </p>
    </div>
  );
}
