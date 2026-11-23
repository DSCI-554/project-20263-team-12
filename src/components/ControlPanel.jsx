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
  buildingTotal,
}) {
  const groups = ['Primary analysis', 'Reachability', 'Potential charging need'];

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
          <optgroup key={group} label={group.toUpperCase()}>
            {METRIC_LIST.filter((m) => m.group === group).map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      {metricId === 'need_supply_class' ? (
        <p className="cr-primary-question">
          <strong>Primary question:</strong> Where is potential public-charging need high but shared reachable DCFC supply low?
        </p>
      ) : null}
      <p className="cr-control-note">
        Driving · 15-minute threshold · DC fast charging · City of Los Angeles census block groups
      </p>

      <div className="cr-section-title mt-3">Layers</div>
      <Switch
        id="layer-block-groups"
        label={`Block-group choropleth (${summary.blockGroups.toLocaleString()})`}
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
      {buildingTotal ? (
        <Switch
          id="layer-buildings"
          label="Residential buildings"
          hint={` · ${buildingTotal.toLocaleString()} · zoom in`}
          checked={layers.buildings}
          onChange={(v) => onLayerChange('buildings', v)}
        />
      ) : null}
      <Switch
        id="layer-routes"
        label="Route layer"
        hint={selectedBlockGroupId ? ` · ${selectedStationId ? 'selected' : 'nearest'} DCFC route` : selectedGEOID ? ' · selected tract' : ' · click a block group'}
        checked={layers.routes}
        onChange={(v) => onLayerChange('routes', v)}
      />
      <Switch
        id="layer-catchment"
        label="Station catchment (15 min)"
        hint={selectedStationId ? ' · selected station' : ' · click a station'}
        checked={layers.catchment}
        onChange={(v) => onLayerChange('catchment', v)}
      />
      <p className="cr-hint-block">
        A catchment holds every block group that can drive to the station within 15 minutes, so it can reach far beyond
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
          <strong>{summary.stations.toLocaleString()}</strong> stations
        </div>
      </div>
      <p className="cr-control-note">
        Real 2024 Census block groups are limited to populated areas assigned to the City of Los Angeles.
        Each origin is placed in a populated 2020 Census block, then snapped to the OSM driving network.
      </p>
      <p className="cr-control-note">
        Free-flow drive times use no real-time traffic. Reported ports are installed capacity, not live
        availability. A port reachable from several areas is counted in each area, so do not sum across areas.
      </p>
    </div>
  );
}
