import { legendItems, NO_DATA_COLOR } from '../lib/metrics';

export default function Legend({ metric }) {
  const items = legendItems(metric);
  const isThreshold = metric.type === 'threshold';

  return (
    <div className="cr-legend">
      <div className="cr-section-title">Legend</div>
      <div className="cr-legend-metric">{metric.label}</div>

      {isThreshold ? (
        <ul className="cr-legend-list">
          {items.map((item) => (
            <li key={item.label}>
              <span className="cr-legend-swatch" style={{ background: item.color }} />
              <span>{item.label}</span>
            </li>
          ))}
          <li>
            <span
              className="cr-legend-swatch"
              style={{ background: `rgb(${NO_DATA_COLOR.slice(0, 3).join(',')})` }}
            />
            <span>No data</span>
          </li>
        </ul>
      ) : (
        <>
          <div className="cr-gradient-wrap">
            <div
              className="cr-gradient"
              style={{
                background: `linear-gradient(90deg, ${items
                  .map((i) => i.color)
                  .join(', ')})`,
              }}
            />
            <div className="cr-gradient-ticks">
              {items.map((item) => (
                <span key={item.label}>{item.label}</span>
              ))}
            </div>
          </div>
          <ul className="cr-legend-list cr-legend-inline">
            <li>
              <span
                className="cr-legend-swatch"
                style={{ background: `rgb(${NO_DATA_COLOR.slice(0, 3).join(',')})` }}
              />
              <span>No data</span>
            </li>
          </ul>
        </>
      )}

      <p className="cr-legend-note">{metric.description}</p>
    </div>
  );
}
