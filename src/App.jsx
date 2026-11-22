import { useEffect, useState } from 'react';
import ReachabilityPage from './pages/ReachabilityPage';

export default function App() {
  const [showAbout, setShowAbout] = useState(false);

  useEffect(() => {
    document.title = 'ChargeReach LA · Need, supply and routes';
  }, []);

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
            <div className="cr-brand-sub">Potential need, shared DCFC supply and driving routes · City of Los Angeles</div>
          </div>
        </div>
        <div className="cr-header-right">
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
            The primary measure combines potential charging need (renter-occupied housing share) with 2SFCA shared
            supply. Each station's reported ports are divided among renter households in all populated Census block
            groups that can reach it within 15 minutes. Driving times and routes are computed offline on the directed
            OpenStreetMap drivable network from population-informed residential origins.
          </p>
          <p className="mb-0">
            Stations come from AFDC; demographics come from the 2024 ACS; block groups, populated origin blocks and
            the city boundary come from Census TIGER/Line. Times are free-flow estimates without live traffic,
            queues or outages. Reported ports are installed capacity, not live availability. Stations outside the
            city can serve city residents through the 10-mile network buffer.
          </p>
        </div>
      ) : null}

      <div id="page-content" className="cr-page-host" tabIndex={-1}>
        <section className="cr-page" aria-label="Need, shared supply and reachability dashboard">
          <ReachabilityPage />
        </section>
      </div>

      <footer className="cr-footer">
        DSCI 554 · Team 12 · final dashboard · computed accessibility, not a live availability feed
      </footer>
    </div>
  );
}
