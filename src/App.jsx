import { useEffect, useState } from 'react';
import ReachabilityPage from './pages/ReachabilityPage';
import PrimaryPage from './pages/PrimaryPage';

const currentPage = () => window.location.hash === '#need-supply' ? 'need-supply' : 'reachability';

export default function App() {
  const [showAbout, setShowAbout] = useState(false);
  const [page, setPage] = useState(currentPage);
  const [visitedPrimary, setVisitedPrimary] = useState(() => currentPage() === 'need-supply');

  useEffect(() => {
    const syncPage = () => {
      const next = currentPage();
      setPage(next);
      if (next === 'need-supply') setVisitedPrimary(true);
    };
    window.addEventListener('hashchange', syncPage);
    return () => window.removeEventListener('hashchange', syncPage);
  }, []);

  useEffect(() => {
    document.title = `ChargeReach LA · ${page === 'need-supply' ? 'Need vs. supply' : 'Reachability map'}`;
  }, [page]);

  return (
    <div className="cr-app">
      <a className="cr-skip-link" href="#page-content" onClick={(event) => {
        event.preventDefault();
        document.getElementById('page-content')?.focus();
      }}>Skip to visualization</a>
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
            aria-controls="data-method"
          >
            {showAbout ? 'Hide method' : 'Data & method'}
          </button>
        </div>
      </header>

      {showAbout ? (
        <div className="cr-about" id="data-method" role="region" aria-label="Data and method">
          <p>
            Drive times are computed offline on the OpenStreetMap drivable network from an internal representative
            point in each census tract to every public, open DC fast charging station in a 10-mile buffer around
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

      <nav className="cr-navigation nav" aria-label="Visualization pages">
        <a className={`nav-link ${page === 'need-supply' ? 'active' : ''}`} href="#need-supply"
          aria-current={page === 'need-supply' ? 'page' : undefined}>
          <span>01</span> Need vs. supply <small>Design preview</small>
        </a>
        <a className={`nav-link ${page === 'reachability' ? 'active' : ''}`} href="#reachability"
          aria-current={page === 'reachability' ? 'page' : undefined}>
          <span>02</span> Reachability map <small>Interactive</small>
        </a>
      </nav>

      <div id="page-content" className="cr-page-host" tabIndex={-1}>
        <section className="cr-page" hidden={page !== 'need-supply'} aria-label="Need vs. supply">
          {visitedPrimary && <PrimaryPage />}
        </section>
        <section className="cr-page" hidden={page !== 'reachability'} aria-label="Reachability map">
          <ReachabilityPage />
        </section>
      </div>

      <footer className="cr-footer">
        DSCI 554 · Team 12 · pre-submission build · computed reachability, not a live availability feed
      </footer>
    </div>
  );
}
