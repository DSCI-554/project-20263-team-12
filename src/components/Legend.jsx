import { legendItems } from '../lib/metrics';

const noData = <span className="cr-legend-swatch cr-swatch-nodata" />;

export default function Legend({ metric, cuts }) {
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
            <strong>Priority:</strong> high renter share and low shared DCFC supply within 15 minutes.
          </div>
          {cuts?.need && cuts?.supply ? (
            <div className="cr-bivariate-cuts">
              Terciles · need {cuts.need[0].toFixed(1)}% / {cuts.need[1].toFixed(1)}% renters · supply{' '}
              {cuts.supply[0].toFixed(2)} / {cuts.supply[1].toFixed(2)} ports per 1,000 renter HH
            </div>
          ) : null}
          <div className="cr-legend-inline">{noData} No renter-household data (outline only)</div>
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
            {noData}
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
              {noData}
              <span>No data</span>
            </li>
          </ul>
        </>
      )}

      <p className="cr-legend-note">{metric.description}</p>
    </div>
  );
}
