# ChargeReach LA — design, implementation and reachability results

> **Source notes, not paper text.** The course requires the paper to be written by the students in
> their own words, so this file records decisions, measurements and figure references as bullets.
> Turn each bullet into your own prose; do not paste it.

## 1. What the page is

Single-page React demo at the repository root. It renders a computed reachability measure — driving
time to public open DC fast charging — for all 1,108 census tracts of the City of Los Angeles, and
lets a user compare that access measure with renter and multifamily housing shares.

Two visualization challenges are visible in the same view: the primary challenge (spatial mismatch
between potential need and infrastructure coverage) and the reachability challenge (keeping a
fine-area travel-time choropleth readable while a route layer would otherwise overplot it).

## 2. Data contract

All map layers read the files Member 1 exported; nothing is recomputed in the browser.

| File | Rows / features | Used for |
| --- | --- | --- |
| `la_census_tracts_access_metrics.geojson` | 1,108 polygons | choropleth, tooltips, comparison, selection |
| `la_dcfc_stations_snapped.geojson` | 404 points | station layer, tooltips, station selection |
| `la_tract_nearest_dcfc_routes.geojson` | 1,106 lines | single selected route, "all routes" toggle |
| `station_catchments_15min.json` | 404 entries | station click → tract set |
| `la_city_boundary.geojson` | 1 polygon | city outline |

Key tract fields: `GEOID`, `NAMELSAD`, `population`, `renter_percent`, `multifamily_5plus_percent`,
`travel_time_min`, `route_distance_mi`, `reachable_15min`, `nearest_station_id`,
`nearest_station_name`, `nearest_station_ports`, `stations_5min`, `ports_5min`, `stations_10min`,
`ports_10min`, `stations_15min`, `ports_15min`.

Two tracts (`06037104822`, `06037270101`) have `travel_time_min = 0.0` and no route geometry because
their population-weighted origin snapped onto a station node. The UI states this instead of drawing
nothing silently.

## 3. Design decisions

1. **Fixed condition.** Driving, 15 minutes, public open DC fast charging. The threshold is a policy
   statement, not an optimum, so it is fixed and stated in the header; the explorable dimensions are
   supply volume and demand context, never the mode or the cutoff.
2. **Choropleth first.** 1,108 tract polygons are legible at once; 1,106 routes are not. Routes are
   off by default, a tract click renders exactly one, and an optional "all routes" layer exists to
   demonstrate the overplotting problem it avoids (bright green, 1.2 px, ~31% alpha).
3. **Two colour logics, never mixed.** Travel time uses four interpretable classes (0–3, 3–5, 5–10,
   10–15 min, pale → red, red = worse access). Supply counts use a continuous square-root-scaled blue
   ramp (20–1,596 ports, heavily skewed). Demand variables use purple and green so they cannot be
   confused with an access measure.
4. **Selection instead of a second map.** Clicking a station dims every tract outside its 15-minute
   catchment and overlays the catchment in amber; no additional viewport, no second map.
5. **Comparison without changing the measure.** Linked scatterplot of drive time against renter share
   or multifamily share, with brushing: a dragged range dims non-matching tracts on the map, map
   selection rings the matching dot, dot colour repeats the map's travel-time classes.
6. **Selected route legibility.** A 0.5–1 mi route is ~10 px long at city zoom, so a tract click flies
   the camera to the route's bounding box (zoom 11.2–14). The route is 7–8 px saturated red over a dark
   casing; a reset-view control returns to the city extent.
7. **Honest edge cases.** The six stations near the outer buffer edge have empty catchments; the panel
   explains that this is expected rather than an error.

## 4. Interaction specification

- Hover tract → tooltip: GEOID, name, population, renter %, multifamily %, nearest station, drive time,
  route distance, stations and ports within 5 and 15 minutes.
- Hover station → tooltip: name, address, network, DC fast port count, connector types, access hours.
- Click tract → selects it, dims nothing, draws its nearest-station route, flies to the route, shows the
  tract panel with the active measure plus city-median deltas, and rings the matching scatter dot.
- Click station → selects it, highlights its 15-minute tract catchment, dims the rest of the city, shows
  port count, network, connectors, hours, number of tracts served and the share of the city that is.
- Five layer switches: tract choropleth, stations, route layer, all routes (green), station catchment.
- Measure dropdown: drive time, ports/stations within 5, 10, 15 minutes, renter share, multifamily share.
- Reset selection clears tract, station and brush; reset view returns the camera to the city extent.
- Brush on the comparison chart selects a rectangle in (drive time × demand) space and dims the
  complementary tracts on the map.

## 5. Implementation

- React 18.3 + Vite 5 + Bootstrap 5.3; deck.gl 9.4 for layers, MapLibre GL 4.7 with react-map-gl 7.1 as
  the basemap, CARTO dark-matter style so no API token is needed and the warm choropleth contrasts.
- Layer stack, bottom to top: tract choropleth → catchment fill → catchment outline → city boundary →
  all routes (optional) → route casing → selected route → stations → selected station ring → selected
  tract origin.
- Data loading: five files fetched in parallel from `public/data`, progress shown while loading, indexed
  into Maps (`routesByGeoid`, `catchmentByStation` with JS `Set`, `tractByGeoid`, `stationById`) so click
  responses are dictionary lookups rather than searches.
- Asset size: 7.28 MB raw / 1.02 MB gzip for the five files; the JS bundle is 1.92 MB (535 kB gzip).
  Data assets are copied from `data/processed` at build time; raw shapefiles are never shipped.
- Base path: `vite.config.js` reads `VITE_BASE` (default `/project-20263-team-12/`) and every data URL is
  built from `import.meta.env.BASE_URL`, so the build works under GitHub Pages sub-path hosting.
- Deployment: GitHub Actions builds with `VITE_BASE=/${{ github.event.repository.name }}/` and publishes
  `dist` with `actions/deploy-pages`.
- Implementation problem worth reporting: deck.gl's built-in `onClick` did not fire when a non-interactive
  MapLibre canvas sat above the deck event root. Hover picking worked, clicks did not. The fix drives
  selection from the container's pointer sequence (6 px drag tolerance) plus deck's public
  `pickObject()` ref API, keeping deck's own picking for tooltips.
- Second implementation problem: at city zoom the selected route is only a few pixels long, which read as
  a missing layer. Fixed with the fly-to animation plus a thicker red stroke.

## 6. Reachability results

Provenance: `python scripts/member2_paper_stats.py` → `docs/member2_stats.json`;
`node scripts/validate_web_data.mjs` re-checks counts against Member 1's handoff targets.

Study area: 1,108 tracts, 404 stations, 3,025 DC fast ports, median 4 ports per station.

Drive time to the nearest public DCFC:

- median 2.21 min, p90 4.01 min, maximum 13.08 min
- 72.1% of tracts within 3 min, 95.4% within 5 min, 0.3% over 10 min
- route distance: median 1.24 mi, maximum 7.69 mi

Reachable supply:

- ports within 15 min: minimum 20, median 786.5, maximum 1,596 (≈80× spread)
- stations within 15 min: median 112, maximum 205
- catchments: median 272 tracts per station, maximum 674 (61% of the city), 6 empty

Networks represented (station counts): Tesla 99, eVgo 74, ChargePoint 64, Electrify America 45,
EVCS 36.

Demand context and its relationship to access:

- drive time vs renter share: r = −0.46 (n = 1,101); vs multifamily 5+ share: r = −0.44 (n = 1,102)
- slowest decile (≥ 4.01 min): mean renter share 36.6%, mean multifamily 20.2%
- fastest decile: mean renter share 81.3%, mean multifamily 70.6%

Reading of that result: drive-time access is good almost everywhere and is *better* in renter-dense,
multifamily tracts, where stations cluster along commercial corridors. The inequity visible in this
dataset is in the volume and capacity of reachable supply (80× spread), not in raw proximity. The
measure cannot see price, reliability, queueing or overnight charging, which matter more to renters
who cannot charge at home — state that as a limitation, not as a finding.

## 7. Figures in `docs/figures/`

- `fig1-choropleth.png` — default city view: drive-time choropleth, 404 stations, legend, comparison chart.
- `fig2-tract-route.png` — a tract selected: nearest-station route in red after the fly-to, tract panel.
- `fig3-station-catchment.png` — a station selected: 15-minute catchment highlighted, 590 of 1,108 tracts.
- `fig4-comparison.png` — brushed comparison between drive time and renter share, linked dimming.
- `fig5-empty-catchment.png` — edge station with an empty catchment and its explanation.
- `fig6-all-routes.png` — the optional all-routes layer (green) at city scale.
- `fig7-all-routes-zoomed.png` — all routes plus one selected route (red on green).

Captions should name the measure, mode, threshold, and data dates. Recapture from the deployed URL
before the paper is final.

## 8. What to write where (in your own words)

Design and Implementation:

- the two-challenge framing and why one screen carries both
- the encoding table in words: what each visual channel encodes and why
- the overplotting decision, including the "one route on demand" rule and the optional green layer
- the interaction inventory (hover, click, toggles, brush, reset) and what question each answers
- stack choices (deck.gl for picking and layer performance, MapLibre for the basemap) and why no token
- the two implementation problems above, stated as problems and fixes
- generative-AI disclosure required by the course

Reachability Results:

- the distributions above, with the number of units and the source date
- what the choropleth shows at city scale and a named example tract
- what a station catchment means and why it is large (free-flow speeds, highways, overlap)
- the comparison result and the honest interpretation
- limitations: free-flow times, tract aggregation, ports ≠ working chargers, no price or reliability

## 9. Reproduction

```bash
npm install
npm run dev                      # http://localhost:5173/project-20263-team-12/
npm run build && npm run preview # http://localhost:4173/project-20263-team-12/
node scripts/validate_web_data.mjs
python scripts/member2_paper_stats.py
```
