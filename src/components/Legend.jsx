import { legendItems, NO_DATA_COLOR } from '../lib/metrics';

export default function Legend({ metric }) {
  const items = legendItems(metric);
  const isThreshold = metric.type === 'threshold';
  const isBivariate = metric.type === 'bivariate';

  return (
    <div className="cr-legend">
      <div className="cr-section-title">Legend</div>
      <div className="cr-legend-metric">{metric.label}</div>

      {isBivariate ? (
        <div className="cr-bivariate-wrap" aria-label="Bivariate legend: potential need by shared supply">
          <p className="cr-bivariate-explainer">
            Each block group is classified by <strong>potential need</strong> and <strong>shared reachable supply</strong>.
          </p>
          <div className="cr-bivariate-axis-title">Shared DCFC supply</div>
          <div className="cr-bivariate-table">
            <span className="cr-bivariate-corner">Potential<br />need</span>
            {['Low', 'Medium', 'High'].map((label) => <span key={label} className="cr-bivariate-column-label">{label}</span>)}
            {[2, 1, 0].map((needClass) => (
              <div className="cr-bivariate-row" key={needClass}>
                <span className="cr-bivariate-row-label">{['Low', 'Medium', 'High'][needClass]}</span>
                {[0, 1, 2].map((supplyClass) => {
                  const item = items[needClass * 3 + supplyClass];
                  const priority = needClass === 2 && supplyClass === 0;
                  return (
                    <span key={item.value} className={`cr-bivariate-cell${priority ? ' is-priority' : ''}`} style={{ background: item.color }} title={item.label}>
                      {priority ? 'Priority' : ''}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="cr-bivariate-reading">
            <strong>Priority areas</strong> have a high renter-occupied housing share but low shared DCFC supply reachable within 15 minutes.
          </div>
          <div className="cr-legend-inline"><span className="cr-legend-swatch" style={{ background: `rgb(${NO_DATA_COLOR.slice(0, 3).join(',')})` }} /> No renter-household data</div>
        </div>
      ) : isThreshold ? (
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
