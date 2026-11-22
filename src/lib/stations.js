// Helpers for station attributes used by the nearby-options panel.
//
// AFDC pricing is optional: the November 2026 station snapshot has no price for
// these stations, so every station must show "Not reported". A missing price is
// never treated as free and no night-time price is invented.

const CONNECTOR_LABELS = {
  J1772: 'J1772',
  J1772COMBO: 'CCS',
  CHADEMO: 'CHAdeMO',
  TESLA: 'Tesla',
  NACS: 'NACS',
  'J1772COMBO/TESLA': 'CCS / Tesla',
};

export function connectorTokens(station) {
  const raw = station?.properties?.['EV Connector Types'] ?? station?.['EV Connector Types'] ?? '';
  return String(raw)
    .split(/[\s,;/]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t === 'CCS' ? 'J1772COMBO' : t.toUpperCase()));
}

export function connectorLabel(token) {
  return CONNECTOR_LABELS[token] ?? token;
}

export function connectorSummary(station) {
  const tokens = connectorTokens(station);
  return tokens.length ? tokens.map(connectorLabel).join(', ') : 'Not reported';
}

/** All connector tokens present in the station layer, for the filter menu. */
export function allConnectorTokens(stations) {
  const set = new Set();
  stations.forEach((s) => connectorTokens(s).forEach((t) => set.add(t)));
  return [...set].sort((a, b) => connectorLabel(a).localeCompare(connectorLabel(b)));
}

export function hoursText(station) {
  const raw = station?.properties?.['Access Days Time'] ?? station?.['Access Days Time'];
  return raw ? String(raw) : 'Not reported';
}

/** Only an explicit "24 hours" string counts as 24-hour access. */
export function isOpen24(station) {
  const raw = station?.properties?.['Access Days Time'] ?? station?.['Access Days Time'];
  return typeof raw === 'string' && /^24 hours/i.test(raw.trim());
}

export function priceText(station) {
  const p = station?.properties ?? station ?? {};
  const raw = p['EV Pricing'] ?? p.reported_price ?? p.price ?? null;
  if (raw === null || raw === undefined) return null;
  const text = String(raw).trim();
  return text.length ? text : null;
}

export function displayPrice(station) {
  return priceText(station) ?? 'Not reported';
}

export function priceRank(station) {
  const text = priceText(station);
  if (!text) return Number.POSITIVE_INFINITY;
  if (/free/i.test(text)) return 0;
  const match = text.replace(/,/g, '').match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) : Number.POSITIVE_INFINITY;
}

export function portsOf(station) {
  const raw = station?.properties?.['EV DC Fast Count'] ?? station?.['EV DC Fast Count'];
  return Number(raw) || 0;
}

const SORTERS = {
  nearest: (a, b) => a.travel_time_min - b.travel_time_min || a.distance_mi - b.distance_mi,
  ports: (a, b) => portsOf(b.station) - portsOf(a.station) || a.travel_time_min - b.travel_time_min,
  price: (a, b) =>
    priceRank(a.station) - priceRank(b.station) ||
    a.travel_time_min - b.travel_time_min,
};

export function buildNearbyOptions({
  options = [],
  stationById,
  sort = 'nearest',
  filters,
}) {
  const maxTravel = filters?.maxTravel ?? 15;
  const minPorts = filters?.minPorts ?? 0;
  const connector = filters?.connector ?? 'any';
  const open24 = Boolean(filters?.open24);
  const pricingOnly = Boolean(filters?.pricingOnly);

  const rows = options
    .map((option) => {
      const station = stationById.get(String(option.station_id));
      return station ? { ...option, station } : null;
    })
    .filter(Boolean)
    .filter((row) => row.travel_time_min <= maxTravel)
    .filter((row) => portsOf(row.station) >= minPorts)
    .filter((row) => (connector === 'any' ? true : connectorTokens(row.station).includes(connector)))
    .filter((row) => (open24 ? isOpen24(row.station) : true))
    .filter((row) => (pricingOnly ? priceText(row.station) !== null : true));

  return rows.sort(SORTERS[sort] ?? SORTERS.nearest);
}

/** Total options before filters, used to explain empty filter results. */
export function countWithin(options, minutes) {
  return options.filter((o) => o.travel_time_min <= minutes).length;
}
