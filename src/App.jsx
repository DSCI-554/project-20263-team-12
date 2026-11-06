import { useState } from 'react';
import ReachabilityPage from './pages/ReachabilityPage';

export default function App() {
  const [showAbout, setShowAbout] = useState(false);

  return (
    <div className="cr-app">
      <header className="cr-header">
        <div className="cr-brand">
          <span className="cr-logo" aria-hidden="true">
            ⚡
          </span>
          <div>
            <div className="cr-brand-title">ChargeReach LA</div>
            <div className="cr-brand-sub">Public DC fast charging reachability · City of Los Angeles</div>
          </div>
        </div>
        <div className="cr-header-right">
          <span className="badge cr-badge">Driving</span>
          <span className="badge cr-badge">15 min</span>
          <span className="badge cr-badge">DC Fast</span>
          <button
            type="button"
            className="btn btn-sm btn-outline-light"
            onClick={() => setShowAbout((v) => !v)}
            aria-expanded={showAbout}
          >
            {showAbout ? 'Hide method' : 'Data & method'}
          </button>
        </div>
      </header>

      {showAbout ? (
        <div className="cr-about">
          <p>
            Drive times are computed offline on the OpenStreetMap drivable network from a population-weighted
            origin in each census tract to every public, open DC fast charging station in a 10-mile buffer around
            the City of Los Angeles. Stations come from the U.S. Department of Energy Alternative Fuels Data
            Center (retrieved 2026-11-04); demographics come from 2024 ACS 5-year tract estimates; tracts and the
            city boundary come from Census TIGER/Line 2024.
          </p>
          <p className="mb-0">
            Times are free-flow estimates without real-time traffic or queueing. A port reachable from several
            tracts is counted in each of them, so accessible ports must not be summed across tracts. Stations
            outside the city can still serve city tracts because the study area keeps a 10-mile buffer. A station
            catchment is every tract that can drive to that station within 15 minutes, which at free-flow speeds
            means catchments overlap and can extend several miles past the station's neighbourhood.
          </p>
        </div>
      ) : null}

      <ReachabilityPage />

      <footer className="cr-footer">
        DSCI 554 · Team 12 · pre-submission build · computed reachability, not a live availability feed
      </footer>
    </div>
  );
}
