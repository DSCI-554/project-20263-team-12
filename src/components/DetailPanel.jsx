import { buildingSummary } from '../lib/buildings';
import { colorCss, fmtInt, fmtMi, fmtMin, fmtPct, formatValue, METRICS } from '../lib/metrics';

function Row({ label, value, strong }) {
  return (
    <div className={`cr-row${strong ? ' cr-row-strong' : ''}`}>
      <span>{label}</span>
      <span className="num">{value}</span>
    </div>
  );
}

function routePercent(distance, total) {
  if (!total) return '0%';
  return `${Math.round((distance / total) * 100)}%`;
}

export default function DetailPanel({ tract, blockGroup, buildingCounts, hasBuildingData, station, route, catchment, metric, medians, totalTracts, onClear }) {
  if (station) {
    const tractCount = catchment ? catchment.blockGroupSet.size : 0;
    const share = totalTracts ? Math.round((tractCount / totalTracts) * 100) : 0;
    const p = station.properties;
    return (
      <div className="cr-detail">
        <div className="cr-detail-kicker">Selected station</div>
        <h6 className="cr-detail-title">{p['Station Name']}</h6>
        <div className="cr-detail-sub">
          {p['Street Address']}
          {p.City ? `, ${p.City}` : ''}
        </div>
        <Row label="Reported DC fast ports" value={fmtInt(p['EV DC Fast Count'])} strong />
        <Row label="Network" value={p['EV Network'] ?? '—'} />
        <Row label="Connectors" value={p['EV Connector Types'] ?? '—'} />
        <Row label="Access hours" value={p['Access Days Time'] ?? 'Not reported'} />
        <Row label="Reported price" value={p['EV Pricing'] ?? 'Not reported'} />
        <p className="cr-detail-note">AFDC-reported pricing; not a live quote. Rates may vary by time, membership, or charging network.</p>
        <Row label="Last confirmed" value={(p['Date Last Confirmed'] ?? '').slice(0, 10) || '—'} />

        {route ? (
          <>
            <div className="cr-detail-section">Selected route</div>
            <Row label="Estimated drive time" value={fmtMin(route.properties.travel_time_min)} strong />
            <Row label="Route distance" value={fmtMi(route.properties.distance_mi)} />
            <Row
              label="Freeway"
              value={`${fmtMi(route.properties.freeway_distance_mi)} (${routePercent(route.properties.freeway_distance_mi, route.properties.distance_mi)})`}
            />
            <Row
              label="Major roads"
              value={`${fmtMi(route.properties.major_distance_mi)} (${routePercent(route.properties.major_distance_mi, route.properties.distance_mi)})`}
            />
            <Row
              label="Local streets"
              value={`${fmtMi(route.properties.local_distance_mi)} (${routePercent(route.properties.local_distance_mi, route.properties.distance_mi)})`}
            />
            <Row
              label="Freeway used"
              value={route.properties.freeway_refs?.length ? route.properties.freeway_refs.join(', ') : 'None'}
            />
          </>
        ) : null}

        <div className="cr-detail-section">15-minute catchment</div>
        {tractCount > 0 ? (
          <>
            <Row label="LA block groups served" value={`${fmtInt(tractCount)} of ${fmtInt(totalTracts)} (${share}%)`} strong />
            <p className="cr-detail-note">
              A catchment is every block group that can reach this station within a 15-minute drive, so it is not a
              neighbourhood ring: free-flow speeds put 5–15 miles of road inside 15 minutes, catchments overlap
              heavily, and highways pull in areas that are nowhere near the station.
            </p>
          </>
        ) : (
          <div className="alert alert-warning py-2 px-2 cr-alert">
            No populated City of Los Angeles block group reaches this station within 15 minutes. It sits near the outer edge of
            the 10-mile study buffer, so the empty catchment is expected rather than an error.
          </div>
        )}
        <button type="button" className="btn btn-sm btn-outline-light w-100 mt-2" onClick={onClear}>
          Clear selection
        </button>
      </div>
    );
  }

  if (blockGroup) {
    const p = blockGroup.properties;
    const renterDelta = p.renter_percent - medians.renter;
    const mfDelta = p.multifamily_5plus_percent - medians.multifamily;

    return (
      <div className="cr-detail">
        <div className="cr-detail-kicker">Selected block group</div>
        <h6 className="cr-detail-title">{p.location_label ?? p.NAMELSAD}</h6>
        <div className="cr-detail-sub">
          {p.block_group_label ?? p.NAMELSAD}<br />GEOID {p.GEOID}
        </div>

        <div className="cr-metric-hero">
          <span className="cr-hero-chip" style={{ background: colorCss(metric, p[metric.id]) }} />
          <div>
            <div className="cr-hero-value">{formatValue(metric, p[metric.id])}</div>
            <div className="cr-hero-label">{metric.label}</div>
          </div>
        </div>

        <div className="cr-detail-section">Nearest reported public DCFC</div>
        <Row label="Station" value={p.nearest_station_name ?? 'None'} />
        <Row label="Drive time" value={fmtMin(p.travel_time_min)} strong />
        <Row label="Route distance" value={fmtMi(p.route_distance_mi)} />

        <div className="cr-detail-section">Reachable supply</div>
        <Row label="Stations ≤5 min" value={fmtInt(p.stations_5min)} />
        <Row label="Ports ≤5 min" value={fmtInt(p.ports_5min)} />
        <Row label="Stations ≤10 min" value={fmtInt(p.stations_10min)} />
        <Row label="Ports ≤15 min" value={fmtInt(p.ports_15min)} strong />

        <div className="cr-detail-section">Primary analysis</div>
        <Row label="Renter households" value={fmtInt(p.renter_occupied_units)} />
        <Row
          label="2SFCA shared supply"
          value={p.shared_supply_ports_per_1k_renter_hh == null
            ? 'No data'
            : `${Number(p.shared_supply_ports_per_1k_renter_hh).toFixed(2)} ports / 1,000 renter HH`}
          strong
        />
        {p.shared_supply_ports_per_1k_renter_hh != null && medians.shared ? (
          <Row
            label="vs. city median"
            value={(() => {
              const d = (p.shared_supply_ports_per_1k_renter_hh / medians.shared - 1) * 100;
              return `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(0)}% (median ${medians.shared.toFixed(2)})`;
            })()}
          />
        ) : null}
        <Row
          label="Priority class"
          value={p.priority_gap
            ? 'High need · low supply'
            : formatValue(METRICS.need_supply_class, p.need_supply_class)}
        />

        <div className="cr-detail-section">Demand context</div>
        <Row label="Population" value={fmtInt(p.population)} />
        <Row
          label="Renter share"
          value={`${fmtPct(p.renter_percent)} (${renterDelta >= 0 ? '+' : ''}${renterDelta.toFixed(1)} pts vs city)`}
        />
        {hasBuildingData ? (() => {
          const b = buildingSummary(buildingCounts);
          return (
            <Row
              label="Residential buildings (OSM)"
              value={b ? `${fmtInt(b.total)} · ${fmtInt(b.multiUnit)} multi-unit` : 'None mapped'}
            />
          );
        })() : null}
        <Row
          label="Multifamily 5+ share"
          value={`${fmtPct(p.multifamily_5plus_percent)} (${mfDelta >= 0 ? '+' : ''}${mfDelta.toFixed(1)} pts vs city)`}
        />
        <p className="cr-detail-note">
          The origin is located in a populated 2020 Census block inside this block group and snapped to the
          nearest drivable OSM node. Travel time is an estimated free-flow network time; reported ports are
          installed capacity rather than live availability.
        </p>
        <button type="button" className="btn btn-sm btn-outline-light w-100 mt-2" onClick={onClear}>
          Clear selection
        </button>
      </div>
    );
  }

  if (tract) {
    const p = tract.properties;
    const routeExists = p.travel_time_min !== null && p.travel_time_min !== undefined && p.route_distance_mi > 0;
    const renterDelta = p.renter_percent - medians.renter;
    const mfDelta = p.multifamily_5plus_percent - medians.multifamily;

    return (
      <div className="cr-detail">
        <div className="cr-detail-kicker">Selected census tract</div>
        <h6 className="cr-detail-title">{p.NAMELSAD}</h6>
        <div className="cr-detail-sub">GEOID {p.GEOID}</div>

        <div className="cr-metric-hero">
          <span className="cr-hero-chip" style={{ background: colorCss(metric, p[metric.id]) }} />
          <div>
            <div className="cr-hero-value">{formatValue(metric, p[metric.id])}</div>
            <div className="cr-hero-label">{metric.label}</div>
          </div>
        </div>

        <div className="cr-detail-section">Nearest DCFC</div>
        <Row label="Station" value={p.nearest_station_name ?? '—'} />
        <Row label="Drive time" value={fmtMin(p.travel_time_min)} strong />
        <Row label="Route distance" value={fmtMi(p.route_distance_mi)} />
        {!routeExists ? (
          <p className="cr-detail-note">
            No route geometry was exported for this tract: its origin snapped onto the station node, so drive
            time is 0 and the path is empty.
          </p>
        ) : null}

        <div className="cr-detail-section">Reachable supply</div>
        <Row label="Stations ≤ 5 min" value={fmtInt(p.stations_5min)} />
        <Row label="Ports ≤ 5 min" value={fmtInt(p.ports_5min)} />
        <Row label="Stations ≤ 10 min" value={fmtInt(p.stations_10min)} />
        <Row label="Ports ≤ 15 min" value={fmtInt(p.ports_15min)} strong />

        <div className="cr-detail-section">Demand context</div>
        <Row label="Population" value={fmtInt(p.population)} />
        <Row label="Renter share" value={`${fmtPct(p.renter_percent)} (${renterDelta >= 0 ? '+' : ''}${renterDelta.toFixed(1)} pts vs city)`} />
        <Row
          label="Multifamily 5+ share"
          value={`${fmtPct(p.multifamily_5plus_percent)} (${mfDelta >= 0 ? '+' : ''}${mfDelta.toFixed(1)} pts vs city)`}
        />
        <button type="button" className="btn btn-sm btn-outline-light w-100 mt-2" onClick={onClear}>
          Clear selection
        </button>
      </div>
    );
  }

  return (
    <div className="cr-detail cr-empty">
      <div className="cr-detail-kicker">Nothing selected</div>
      <p>
        Click a block group to pick a residential origin and list nearby DCFC options. Click a green station dot
        to highlight every populated block group inside its 15-minute catchment. Travel times are estimated
        free-flow network times and reported port counts are not live availability.
      </p>
      <ul className="cr-empty-list">
        <li>Choropleth: {metric.label.toLowerCase()}</li>
        <li>Route layer shows one path at a time to avoid overplotting.</li>
        <li>Comparison chart links drive time to renter and multifamily shares.</li>
      </ul>
    </div>
  );
}
