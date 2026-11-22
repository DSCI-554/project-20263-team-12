import {
  connectorLabel,
  connectorSummary,
  displayPrice,
  hoursText,
  portsOf,
  priceText,
} from '../lib/stations';

const SORT_OPTIONS = [
  { id: 'nearest', label: 'Nearest' },
  { id: 'ports', label: 'Most ports' },
  { id: 'price', label: 'Lowest reported price' },
];

const TRAVEL_OPTIONS = [5, 10, 15];
const PORT_OPTIONS = [
  { value: 0, label: 'Any' },
  { value: 2, label: '2+' },
  { value: 4, label: '4+' },
  { value: 6, label: '6+' },
  { value: 8, label: '8+' },
];

function Toggle({ id, label, checked, onChange }) {
  return (
    <label className="cr-filter-toggle" htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        className="form-check-input"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

export default function NearbyPanel({
  blockGroup,
  rows,
  optionsCount,
  filters,
  onFiltersChange,
  sort,
  onSortChange,
  selectedStationId,
  onSelectStation,
  connectorOptions,
  onClearFilters,
  onClearSelection,
}) {
  if (!blockGroup) return null;
  const props = blockGroup.properties;
  const pricingOnlyEmpty = filters.pricingOnly && rows.length === 0;

  return (
    <section className="cr-nearby" aria-label="Nearby DCFC options">
      <div className="cr-nearby-head">
        <div>
          <div className="cr-detail-kicker">Nearby DCFC options</div>
          <h6 className="cr-nearby-title">{props.NAMELSAD}</h6>
          <div className="cr-nearby-sub">
            {rows.length} of {optionsCount} stations · within {filters.maxTravel} min
          </div>
        </div>
        <button type="button" className="btn btn-sm btn-outline-light" onClick={onClearSelection}>
          Clear
        </button>
      </div>

      <div className="cr-seg" role="group" aria-label="Sort nearby stations">
        {SORT_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`cr-seg-btn${sort === option.id ? ' is-active' : ''}`}
            aria-pressed={sort === option.id}
            onClick={() => onSortChange(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="cr-filters">
        <label className="cr-filter">
          <span>Drive time</span>
          <select
            className="form-select form-select-sm cr-select"
            value={filters.maxTravel}
            onChange={(event) => onFiltersChange({ maxTravel: Number(event.target.value) })}
          >
            {TRAVEL_OPTIONS.map((minutes) => (
              <option key={minutes} value={minutes}>
                Within {minutes} min
              </option>
            ))}
          </select>
        </label>

        <label className="cr-filter">
          <span>Minimum ports</span>
          <select
            className="form-select form-select-sm cr-select"
            value={filters.minPorts}
            onChange={(event) => onFiltersChange({ minPorts: Number(event.target.value) })}
          >
            {PORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="cr-filter">
          <span>Connector</span>
          <select
            className="form-select form-select-sm cr-select"
            value={filters.connector}
            onChange={(event) => onFiltersChange({ connector: event.target.value })}
          >
            <option value="any">Any connector</option>
            {connectorOptions.map((token) => (
              <option key={token} value={token}>
                {connectorLabel(token)}
              </option>
            ))}
          </select>
        </label>

        <div className="cr-filter-toggles">
          <Toggle
            id="filter-open24"
            label="Open 24 hours"
            checked={filters.open24}
            onChange={(value) => onFiltersChange({ open24: value })}
          />
          <Toggle
            id="filter-pricing"
            label="Pricing available"
            checked={filters.pricingOnly}
            onChange={(value) => onFiltersChange({ pricingOnly: value })}
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="cr-nearby-empty">
          <p>
            {pricingOnlyEmpty
              ? 'No station in this snapshot reports a price, so the pricing filter matches nothing. Missing prices are kept as "Not reported" and are not treated as free.'
              : `No station matches these filters within ${filters.maxTravel} minutes.`}
          </p>
          <button type="button" className="btn btn-sm btn-outline-light" onClick={onClearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <ol className="cr-nearby-list">
          {rows.map((row) => {
            const station = row.station;
            const selected = String(selectedStationId ?? '') === String(row.station_id);
            const price = priceText(station);
            return (
              <li key={row.station_id} className={selected ? 'is-selected' : undefined}>
                <button type="button" onClick={() => onSelectStation(String(row.station_id))}>
                  <span className="cr-nearby-row-top">
                    <span className="cr-nearby-name">{station.properties['Station Name']}</span>
                    <span className="cr-nearby-time">
                      {row.travel_time_min.toFixed(1)} min
                      {row.routed
                        ? <span className="cr-routed-badge">routed</span>
                        : <span className="cr-est-badge">est.</span>}
                    </span>
                  </span>
                  <span className="cr-nearby-meta">
                    {portsOf(station)} DCFC ports · {connectorSummary(station)}
                  </span>
                  <span className="cr-nearby-meta">
                    {station.properties['EV Network'] ?? 'Network not reported'} · {row.distance_mi.toFixed(2)} mi{' '}
                    {row.routed ? 'routed' : 'straight line'}
                  </span>
                  <span className="cr-nearby-meta">{hoursText(station)}</span>
                  <span className={`cr-nearby-price${price ? '' : ' is-missing'}`}>
                    {price ? `Reported price: ${displayPrice(station)}` : 'Price: Not reported'}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <p className="cr-nearby-note">
        Block-group origins are synthetic. Routes to the five nearest stations are real OSRM road paths with
        routed drive times; the remaining options keep straight-line estimates. Times are free-flow, without
        traffic, queues or outages. Hover a cyan route on the map to read its estimate.
      </p>
    </section>
  );
}
