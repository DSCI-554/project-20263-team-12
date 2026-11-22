import { useMemo, useRef, useState } from 'react';
import { METRICS, colorCss, fmtPct } from '../lib/metrics';

const W = 340;
const H = 248;
const M = { top: 10, right: 10, bottom: 34, left: 38 };
const PLOT_W = W - M.left - M.right;
const PLOT_H = H - M.top - M.bottom;

const Y_OPTIONS = [
  { id: 'renter_percent', label: 'Renter share' },
  { id: 'multifamily_5plus_percent', label: 'Multifamily 5+' },
];

function pearson(points) {
  const n = points.length;
  if (n < 3) return null;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  points.forEach((p) => {
    const a = p.x - mx;
    const b = p.y - my;
    num += a * b;
    dx += a * a;
    dy += b * b;
  });
  const den = Math.sqrt(dx * dy);
  return den === 0 ? null : num / den;
}

export default function ComparisonChart({
  features,
  selectedGEOID,
  onSelectTract,
  brushGeoids,
  onBrushChange,
  onClearBrush,
  medians,
}) {
  const [yMetricId, setYMetricId] = useState('renter_percent');
  const [drag, setDrag] = useState(null);
  const svgRef = useRef(null);

  const xMetric = METRICS.travel_time_min;
  const yMetric = METRICS[yMetricId];

  const points = useMemo(
    () =>
      features
        .map((f) => {
          const p = f.properties;
          if (p.travel_time_min === null || p[yMetricId] === null) return null;
          return {
            geoid: String(p.GEOID),
            x: p.travel_time_min,
            y: p[yMetricId],
            pop: p.population ?? 0,
          };
        })
        .filter(Boolean),
    [features, yMetricId],
  );

  const xMax = 14;
  const sx = (v) => M.left + (Math.min(v, xMax) / xMax) * PLOT_W;
  const sy = (v) => M.top + PLOT_H - (Math.max(0, Math.min(100, v)) / 100) * PLOT_H;

  const r = useMemo(() => pearson(points), [points]);
  const [dragStart, dragEnd] = [drag?.start, drag?.end];

  const toViewBox = (event) => {
    const rect = svgRef.current.getBoundingClientRect();
    return [
      ((event.clientX - rect.left) / rect.width) * W,
      ((event.clientY - rect.top) / rect.height) * H,
    ];
  };

  const inPlot = ([x, y]) => x >= M.left && x <= M.left + PLOT_W && y >= M.top && y <= M.top + PLOT_H;

  const handlePointerDown = (event) => {
    const pt = toViewBox(event);
    if (!inPlot(pt)) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDrag({ start: pt, end: pt });
  };

  const handlePointerMove = (event) => {
    if (!drag) return;
    setDrag((d) => (d ? { ...d, end: toViewBox(event) } : d));
  };

  const handlePointerUp = (event) => {
    if (!drag) return;
    const end = toViewBox(event);
    const [x0, y0] = drag.start;
    const [x1, y1] = end;
    const width = Math.abs(x1 - x0);
    const height = Math.abs(y1 - y0);
    setDrag(null);

    if (width < 5 && height < 5) {
      const px = x1;
      const py = y1;
      let best = null;
      let bestDist = 7;
      points.forEach((p) => {
        const d = Math.hypot(sx(p.x) - px, sy(p.y) - py);
        if (d < bestDist) {
          best = p;
          bestDist = d;
        }
      });
      if (best) {
        onSelectTract(best.geoid);
      } else if (brushGeoids.size) {
        onClearBrush();
      }
      return;
    }

    const xMinVal = ((Math.min(x0, x1) - M.left) / PLOT_W) * xMax;
    const xMaxVal = ((Math.max(x0, x1) - M.left) / PLOT_W) * xMax;
    const yMinVal = 100 - ((Math.max(y0, y1) - M.top) / PLOT_H) * 100;
    const yMaxVal = 100 - ((Math.min(y0, y1) - M.top) / PLOT_H) * 100;

    const selected = new Set(
      points
        .filter((p) => p.x >= xMinVal && p.x <= xMaxVal && p.y >= yMinVal && p.y <= yMaxVal)
        .map((p) => p.geoid),
    );
    onBrushChange(selected);
  };

  const brushActive = brushGeoids.size > 0;
  const brushRect = dragStart && dragEnd
    ? {
        x: Math.min(dragStart[0], dragEnd[0]),
        y: Math.min(dragStart[1], dragEnd[1]),
        width: Math.abs(dragEnd[0] - dragStart[0]),
        height: Math.abs(dragEnd[1] - dragStart[1]),
      }
    : null;

  return (
    <div className="cr-chart">
      <div className="cr-chart-head">
        <div>
          <div className="cr-section-title mb-0">Drive time vs. potential need</div>
          <div className="cr-chart-sub">
            Each dot is a block group · {points.length.toLocaleString()} shown · correlation r = {r === null ? '—' : r.toFixed(2)}
          </div>
        </div>
        <div className="btn-group btn-group-sm" role="group" aria-label="Comparison variable">
          {Y_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`btn ${yMetricId === opt.id ? 'btn-info' : 'btn-outline-light'}`}
              onClick={() => setYMetricId(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="cr-chart-svg"
        role="img"
        aria-label={`Scatterplot of drive time to the nearest DCFC against ${yMetric.label}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => setDrag(null)}
      >
        {[0, 25, 50, 75, 100].map((tick) => (
          <g key={`yt-${tick}`}>
            <line x1={M.left} x2={M.left + PLOT_W} y1={sy(tick)} y2={sy(tick)} className="cr-grid" />
            <text x={M.left - 6} y={sy(tick) + 3} className="cr-tick" textAnchor="end">
              {tick}
            </text>
          </g>
        ))}
        {[0, 3, 5, 10, 14].map((tick) => (
          <g key={`xt-${tick}`}>
            <line x1={sx(tick)} x2={sx(tick)} y1={M.top} y2={M.top + PLOT_H} className="cr-grid" />
            <text x={sx(tick)} y={M.top + PLOT_H + 13} className="cr-tick" textAnchor="middle">
              {tick}
            </text>
          </g>
        ))}

        <line x1={M.left} x2={M.left + PLOT_W} y1={M.top + PLOT_H} y2={M.top + PLOT_H} className="cr-axis" />
        <line x1={M.left} x2={M.left} y1={M.top} y2={M.top + PLOT_H} className="cr-axis" />

        <line
          x1={M.left}
          x2={M.left + PLOT_W}
          y1={sy(medians[yMetricId === 'renter_percent' ? 'renter' : 'multifamily'])}
          y2={sy(medians[yMetricId === 'renter_percent' ? 'renter' : 'multifamily'])}
          className="cr-median"
        />
        <text
          x={M.left + 4}
          y={sy(medians[yMetricId === 'renter_percent' ? 'renter' : 'multifamily']) - 3}
          className="cr-median-label"
        >
          city median {fmtPct(medians[yMetricId === 'renter_percent' ? 'renter' : 'multifamily'])}
        </text>

        {points.map((p) => (
          <circle
            key={p.geoid}
            cx={sx(p.x)}
            cy={sy(p.y)}
            r={p.geoid === selectedGEOID ? 4.6 : 2.6}
            fill={colorCss(xMetric, p.x)}
            className={`cr-dot${brushActive && !brushGeoids.has(p.geoid) ? ' cr-dot-dim' : ''}${
              p.geoid === selectedGEOID ? ' cr-dot-selected' : ''
            }`}
          />
        ))}

        {brushRect ? <rect {...brushRect} className="cr-brush-rect" /> : null}

        <text x={M.left + PLOT_W / 2} y={H - 2} className="cr-axis-label" textAnchor="middle">
          Drive time to nearest DCFC (min)
        </text>
        <text
          x={10}
          y={M.top + PLOT_H / 2}
          className="cr-axis-label"
          textAnchor="middle"
          transform={`rotate(-90 10 ${M.top + PLOT_H / 2})`}
        >
          {yMetric.shortLabel} (%)
        </text>
      </svg>

      <div className="cr-chart-foot">
        <span>Farther right = longer drive · higher = larger {yMetric.shortLabel.toLowerCase()}</span>
        {brushActive ? (
          <button type="button" className="btn btn-sm btn-outline-info py-0" onClick={onClearBrush}>
            Clear brush ({brushGeoids.size})
          </button>
        ) : (
          <span className="cr-chart-hint">Drag to brush · click a dot to select its block group</span>
        )}
      </div>
    </div>
  );
}
