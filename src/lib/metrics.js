// Metric definitions, colour scales and number formatting for the reachability map.
// Every value used here comes from data/processed/la_census_tracts_access_metrics.geojson.

const nf = new Intl.NumberFormat('en-US');

const PALETTES = {
  // Index = need class * 3 + supply class. Built in CAM02-UCS for the dark basemap: lightness rises one
  // step per class on both axes, need adds orange and supply adds blue. Under simulated deuteranopia,
  // protanopia and tritanopia (colorspacious, severity 100) the closest two cells stay 16.7 apart.
  needSupply: ['#3f3d3d', '#4f6078', '#4784d0', '#755636', '#837e7f', '#96a5c1', '#b56a07', '#c39977', '#d2c9cc'],
  // low drive time -> pale, high drive time -> deep red (long drive = poor access)
  travel: ['#ffffcc', '#ffeda0', '#fed976', '#feb24c', '#fd8d3c', '#fc4e2a', '#e31a1c', '#b10026'],
  // more supply -> deeper blue
  supply: ['#ffffd9', '#edf8b1', '#c7e9b4', '#7fcdbb', '#41b6c4', '#1d91c0', '#225ea8', '#0c2c84'],
  // more residents -> deeper blue
  population: ['#f7fbff', '#deebf7', '#c6dbef', '#9ecae1', '#6baed6', '#4292c6', '#2171b5', '#084594'],
  // demand context -> purple
  demand: ['#fcfbfd', '#efedf5', '#dadaeb', '#bcbddc', '#9e9ac8', '#807dba', '#6a51a3', '#54278f'],
  // housing mix -> green
  housing: ['#f7fcf5', '#e5f5e0', '#c7e9c0', '#a1d99b', '#74c476', '#41ab5d', '#238b45', '#005a32'],
};

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

/** Sample an 8-stop palette at t in [0,1]. */
function samplePalette(palette, t) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  const scaled = clamped * (palette.length - 1);
  const i = Math.min(palette.length - 2, Math.floor(scaled));
  const f = scaled - i;
  const a = hexToRgb(palette[i]);
  const b = hexToRgb(palette[i + 1]);
  return [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * f));
}

// Drawn as an outline only, so it cannot be confused with the dark low-need, low-supply class.
export const NO_DATA_COLOR = [0, 0, 0, 0];
export const NO_DATA_SWATCH = 'transparent';

export const METRICS = {
  need_supply_class: {
    id: 'need_supply_class',
    label: 'Need vs. shared DCFC supply',
    shortLabel: 'Need / shared supply',
    group: 'Primary analysis',
    type: 'bivariate',
    palette: PALETTES.needSupply,
    description: 'Potential need is renter-occupied housing share. Shared supply is a 2SFCA measure that divides each station’s reported ports among renter households in all block groups able to reach it within 15 minutes. Saturated orange marks high-need, low-supply priority areas. Lighter means more need, more supply, or both.',
    format: (value) => {
      const labels = ['Low need · low supply', 'Low need · medium supply', 'Low need · high supply', 'Medium need · low supply', 'Medium need · medium supply', 'Medium need · high supply', 'High need · low supply', 'High need · medium supply', 'High need · high supply'];
      return labels[value] ?? 'No data';
    },
    valueLabel: 'need and shared supply',
  },
  travel_time_min: {
    id: 'travel_time_min',
    label: 'Drive time to nearest DCFC',
    shortLabel: 'Drive time',
    group: 'Reachability',
    type: 'threshold',
    palette: PALETTES.travel,
    unit: 'min',
    domain: [0, 15],
    classes: [0, 3, 5, 10, 15],
    legendLabels: ['0–3 min', '3–5 min', '5–10 min', '10–15 min'],
    description:
      'Estimated free-flow driving time from each population-informed block-group origin to the nearest reported public open DC fast charging station on the directed OSM road network.',
    format: (v) => `${v.toFixed(2)} min`,
    axisFormat: (v) => Number(v).toFixed(0),
    valueLabel: 'drive time',
  },
  ports_15min: {
    id: 'ports_15min',
    label: 'Reported DC fast ports within 15 min',
    shortLabel: 'Ports ≤ 15 min',
    group: 'Reachability & supply',
    type: 'continuous',
    scale: 'sqrt',
    palette: PALETTES.supply,
    unit: 'ports',
    domain: [0, 1600],
    ticks: [0, 400, 800, 1200, 1600],
    description:
      'Reported DC fast charging ports at stations reachable within a 15-minute free-flow drive. This is installed capacity, not live availability, and should not be summed across areas.',
    format: (v) => `${nf.format(Math.round(v))} ports`,
    axisFormat: (v) => nf.format(Math.round(v)),
    valueLabel: 'ports within 15 min',
  },
  population: {
    id: 'population',
    label: 'Population',
    shortLabel: 'Population',
    group: 'Potential charging need',
    type: 'threshold',
    palette: PALETTES.population,
    unit: 'residents',
    domain: [0, 14000],
    classes: [0, 1000, 1500, 2000, 2500, Number.POSITIVE_INFINITY],
    legendLabels: ['Under 1,000', '1,000–1,499', '1,500–1,999', '2,000–2,499', '2,500+'],
    description:
      '2024 ACS 5-year population estimate for each populated Census block group. Population indicates where residents are concentrated; it is not a measure of EV ownership.',
    format: (v) => `${nf.format(Math.round(v))} residents`,
    axisFormat: (v) => nf.format(Math.round(v)),
    valueLabel: 'population',
  },
  stations_15min: {
    id: 'stations_15min',
    label: 'DCFC stations within 15 min',
    shortLabel: 'Stations ≤ 15 min',
    group: 'Reachability & supply',
    type: 'continuous',
    scale: 'sqrt',
    palette: PALETTES.supply,
    unit: 'stations',
    domain: [0, 210],
    ticks: [0, 50, 100, 150, 200],
    description: 'Count of distinct public open DC fast charging stations reachable within a 15-minute drive.',
    format: (v) => `${nf.format(Math.round(v))} stations`,
    axisFormat: (v) => nf.format(Math.round(v)),
    valueLabel: 'stations within 15 min',
  },
  ports_10min: {
    id: 'ports_10min',
    label: 'DC fast ports within 10 min',
    shortLabel: 'Ports ≤ 10 min',
    group: 'Access',
    type: 'continuous',
    scale: 'sqrt',
    palette: PALETTES.supply,
    unit: 'ports',
    domain: [0, 720],
    ticks: [0, 200, 400, 600],
    description: 'Number of DC fast charging ports reachable within a 10-minute drive.',
    format: (v) => `${nf.format(Math.round(v))} ports`,
    axisFormat: (v) => nf.format(Math.round(v)),
    valueLabel: 'ports within 10 min',
  },
  stations_10min: {
    id: 'stations_10min',
    label: 'DCFC stations within 10 min',
    shortLabel: 'Stations ≤ 10 min',
    group: 'Access',
    type: 'continuous',
    scale: 'sqrt',
    palette: PALETTES.supply,
    unit: 'stations',
    domain: [0, 105],
    ticks: [0, 25, 50, 75, 100],
    description: 'Count of distinct public open DC fast charging stations reachable within a 10-minute drive.',
    format: (v) => `${nf.format(Math.round(v))} stations`,
    axisFormat: (v) => nf.format(Math.round(v)),
    valueLabel: 'stations within 10 min',
  },
  ports_5min: {
    id: 'ports_5min',
    label: 'DC fast ports within 5 min',
    shortLabel: 'Ports ≤ 5 min',
    group: 'Access',
    type: 'continuous',
    scale: 'sqrt',
    palette: PALETTES.supply,
    unit: 'ports',
    domain: [0, 240],
    ticks: [0, 60, 120, 180, 240],
    description: 'Number of DC fast charging ports reachable within a 5-minute drive.',
    format: (v) => `${nf.format(Math.round(v))} ports`,
    axisFormat: (v) => nf.format(Math.round(v)),
    valueLabel: 'ports within 5 min',
  },
  stations_5min: {
    id: 'stations_5min',
    label: 'DCFC stations within 5 min',
    shortLabel: 'Stations ≤ 5 min',
    group: 'Access',
    type: 'continuous',
    scale: 'sqrt',
    palette: PALETTES.supply,
    unit: 'stations',
    domain: [0, 46],
    ticks: [0, 10, 20, 30, 40],
    description: 'Count of distinct public open DC fast charging stations reachable within a 5-minute drive.',
    format: (v) => `${nf.format(Math.round(v))} stations`,
    axisFormat: (v) => nf.format(Math.round(v)),
    valueLabel: 'stations within 5 min',
  },
  renter_percent: {
    id: 'renter_percent',
    label: 'Renter-occupied housing share',
    shortLabel: 'Renter share',
    group: 'Potential charging need',
    type: 'continuous',
    palette: PALETTES.demand,
    unit: '%',
    domain: [0, 100],
    ticks: [0, 25, 50, 75, 100],
    description:
      'ACS estimate of renter-occupied units as a share of occupied units. Used as demand context for the comparison view, not as a reachability measure.',
    format: (v) => `${v.toFixed(1)}%`,
    axisFormat: (v) => `${Math.round(v)}%`,
    valueLabel: 'renter share',
  },
  multifamily_5plus_percent: {
    id: 'multifamily_5plus_percent',
    label: 'Multifamily 5+ unit share',
    shortLabel: 'Multifamily 5+',
    group: 'Potential charging need',
    type: 'continuous',
    palette: PALETTES.housing,
    unit: '%',
    domain: [0, 100],
    ticks: [0, 25, 50, 75, 100],
    description:
      'ACS estimate of housing units in structures with five or more units, as a share of all housing units. A proxy for households that may lack private overnight charging.',
    format: (v) => `${v.toFixed(1)}%`,
    axisFormat: (v) => `${Math.round(v)}%`,
    valueLabel: 'multifamily share',
  },
};

export const METRIC_LIST = [
  METRICS.need_supply_class,
  METRICS.travel_time_min,
  METRICS.population,
  METRICS.renter_percent,
  METRICS.multifamily_5plus_percent,
];
export const DEFAULT_METRIC = 'need_supply_class';

function classIndex(value, classes) {
  for (let i = classes.length - 1; i >= 0; i -= 1) {
    if (value >= classes[i]) return Math.min(i, classes.length - 2);
  }
  return 0;
}

/** RGBA for a metric value, or the explicit no-data colour. */
export function colorForValue(metric, value, alpha = 210) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return NO_DATA_COLOR;
  const v = Number(value);

  if (metric.type === 'bivariate') {
    const color = hexToRgb(metric.palette[Math.max(0, Math.min(8, Math.round(v)))]);
    return [...color, alpha];
  }

  if (metric.type === 'threshold') {
    const i = classIndex(v, metric.classes);
    const t = (i + 0.5) / (metric.classes.length - 1);
    return [...samplePalette(metric.palette, t), alpha];
  }

  const [lo, hi] = metric.domain;
  let t = (v - lo) / (hi - lo);
  if (metric.scale === 'sqrt') t = Math.sqrt(Math.max(0, t));
  return [...samplePalette(metric.palette, t), alpha];
}

/** Legend rows: {color, label} for both threshold and continuous metrics. */
export function legendItems(metric) {
  if (metric.type === 'bivariate') {
    return metric.palette.map((color, index) => ({ color, label: metric.format(index), value: index }));
  }
  if (metric.type === 'threshold') {
    return metric.legendLabels.map((label, i) => ({
      label,
      color: `rgb(${colorForValue(metric, (metric.classes[i] + metric.classes[i + 1]) / 2, 255).slice(0, 3).join(',')})`,
    }));
  }
  const [lo, hi] = metric.domain;
  return metric.ticks.map((tick) => {
    let t = (tick - lo) / (hi - lo);
    if (metric.scale === 'sqrt') t = Math.sqrt(Math.max(0, t));
    const rgb = samplePalette(metric.palette, t);
    return { label: metric.axisFormat(tick), color: `rgb(${rgb.join(',')})` };
  });
}

export function colorCss(metric, value) {
  return `rgb(${colorForValue(metric, value, 255).slice(0, 3).join(',')})`;
}

export function formatValue(metric, value) {
  if (value === null || value === undefined) return 'No data';
  return metric.format(Number(value));
}

export const fmtInt = (v) => (v === null || v === undefined ? '—' : nf.format(Math.round(v)));
export const fmtPct = (v) => (v === null || v === undefined ? '—' : `${Number(v).toFixed(1)}%`);
export const fmtMin = (v) => (v === null || v === undefined ? '—' : `${Number(v).toFixed(2)} min`);
export const fmtMi = (v) => (v === null || v === undefined ? '—' : `${Number(v).toFixed(2)} mi`);
