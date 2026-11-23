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

const BUILDING_LABELS = ['Single-family', 'Attached house', 'Multi-unit', 'Residential'];

export default function NearbyPanel({
  blockGroup,
  building,
  rows,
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
  return (
    <section className="cr-nearby" aria-label="Nearby DCFC options">
      <div className="cr-nearby-head">
        <div>
          <div className="cr-detail-kicker">Nearby DCFC options</div>
          <h6 className="cr-nearby-title">{props.location_label ?? props.NAMELSAD}</h6>
          <div className="cr-nearby-sub">{props.block_group_label ?? props.NAMELSAD}</div>
          {building ? (
            <div className="cr-nearby-home">
              From a {BUILDING_LABELS[building.type]?.toLowerCase() ?? 'residential'} building; drive times start
              at this block group's population-informed origin.
            </div>
          ) : null}
          <div className="cr-nearby-sub">
            Showing {rows.length} of the top candidates · {props.stations_15min ?? '—'} stations reachable in 15 min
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
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="cr-nearby-empty">
          <p>No station matches these filters within {filters.maxTravel} minutes.</p>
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
                    {portsOf(station)} reported DCFC {portsOf(station) === 1 ? 'port' : 'ports'} · {connectorSummary(station)}
                  </span>
                  <span className="cr-nearby-meta">
                    {station.properties['EV Network'] ?? 'Network not reported'} · {row.distance_mi.toFixed(2)} mi {row.distance_kind}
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
        Candidate drive times use the directed OSM road network. The list keeps up to eight candidates (the
        nearest and the highest-capacity stations); complete 5/10/15-minute totals are in the block-group panel. Times are free-flow estimates
        without traffic, queues or outages, and port counts are reported capacity rather than live availability.
        Prices are optional AFDC-reported text, not live quotes.
      </p>
    </section>
  );
}
