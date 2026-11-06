# Member 2 — Reachability map handoff

Status: **working build** at the repository root. Choropleth, stations, single-selected route,
station catchment, layer toggles, metric switching, tooltips, linked comparison chart, and the
empty-catchment edge case are implemented and browser-tested against the files in `data/processed`.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173/project-20263-team-12/
npm run build    # production build in dist/
npm run preview  # serve dist at http://localhost:4173/project-20263-team-12/
```

`predev` / `prebuild` run `npm run copy-data`, which copies the five web files from
`data/processed` into `public/data` (git-ignored). Raw shapefiles are never shipped.

## Files

```text
index.html                     page shell
vite.config.js                 base path = /project-20263-team-12/ (override with VITE_BASE)
src/App.jsx                    header, "Data & method" panel, footer
src/pages/ReachabilityPage.jsx state: metric, layers, selection, brush, data loading
src/components/MapView.jsx     DeckGL + MapLibre layers, tooltips, picking, zoom controls
src/components/ControlPanel.jsx measure select, layer switches, reset
src/components/Legend.jsx      class/continuous legend bound to the active measure
src/components/DetailPanel.jsx tract and station summaries, empty catchment warning
src/components/ComparisonChart.jsx linked scatter + brush selection
src/lib/metrics.js             metric definitions, colour scales, formatters
src/lib/data.js                BASE_URL-safe loading + indexes (route/station/catchment maps)
public/data/                   generated web assets (git-ignored)
scripts/copy_web_data.mjs      copies the five processed files
scripts/validate_web_data.mjs  asserts handoff counts/medians and cross-file IDs
scripts/member2_paper_stats.py writes docs/member2_stats.json for the paper
.github/workflows/deploy.yml   build + deploy to GitHub Pages on push to main
```

## Integration for Member 4

- The reachability page is self-contained: `import ReachabilityPage from './pages/ReachabilityPage'`
  and render it inside the app shell. It only needs Bootstrap CSS and the two data URLs.
- Nav/route suggestions: `/` (map), `/design` (Figma placeholder). If a router is added, keep the
  app on hash routing or add a `404.html` SPA fallback; the current single page needs neither.
- Base path: `vite.config.js` reads `VITE_BASE` and defaults to `/project-20263-team-12/`. The deploy
  workflow sets it from the repository name. Data URLs use `import.meta.env.BASE_URL`, so they
  survive sub-path hosting.
- Do not commit `public/data` by hand; the build regenerates it. If the app's data directory moves,
  change `FILES` in `src/lib/data.js` and `scripts/copy_web_data.mjs` together.
- Figma placeholder: place the embed on a separate route and link it from the header; the map page
  currently has no placeholder block.

## Design decisions (for the Design and Implementation section)

1. **One fixed condition.** Driving, 15 minutes, public open DC fast charging. The threshold is a
   policy choice, not a derived optimum, so the interface keeps it fixed and makes supply variation
   the explorable dimension. The header states mode, threshold, connector class, and source date.
2. **Choropleth first, routes second.** 1,108 tract polygons are visible at once; 1,106 routes are
   not. The default view hides all routes, a tract click renders exactly one route, and the optional
   "all routes" layer only serves to show why the default is filtered: bright green at 1.2 px and
   ~31% alpha, so the 1,106 overlapping paths stay legible as a mesh without competing with the
   selected route. The selected route is drawn in saturated red (7 px at city scale, 8 px when zoomed)
   over a dark casing so it separates from both the red travel-time class and the basemap, and the
   camera flies to the route's bounding box because a 0.5–1 mi route is only ~10 px long at city zoom.
   A reset-view button returns to the city view; station catchments are too large to frame automatically.
3. **Two colour logics.** Travel time uses four interpretable classes (0–3, 3–5, 5–10, 10–15 min)
   with a pale-to-red ramp where red means worse access. Supply counts use a continuous,
   square-root-scaled blue ramp because the distribution is heavily skewed (20 to 1,596 ports).
   Demand variables use purple/green so they cannot be mistaken for the access measures.
4. **Preattentive selection, not a second map.** Clicking a station dims every tract outside its
   15-minute catchment instead of drawing a second polygon layer; the catchment polygons are drawn
   as a translucent amber overlay with a bright outline on top of the dimmed base.
5. **Comparison without changing the measure.** A linked scatterplot (drive time vs renter share or
   multifamily share) supports brushing: a dragged range dims non-matching tracts on the map, and
   map selection rings the matching dot. Dot colour repeats the map's travel-time classes.
6. **Honest edge cases.** 2 tracts have no route geometry (their origin snapped onto the station
   node, drive time 0.00); 6 stations have empty LA catchments because they sit at the outer buffer
   edge. Both produce explicit UI text rather than silent blanks.
7. **Implementation note.** DeckGL is rendered above a non-interactive MapLibre map. Deck's own
   `onClick` did not fire with this deck.gl/react-map-gl combination, so selection is driven from the
   container pointer sequence plus the public `pickObject()` ref API (6 px drag tolerance). Hover and
   tooltips still use deck's built-in picking.

## Verification log

`node scripts/validate_web_data.mjs` → all 12 checks pass (1,108 tracts, 404 stations, 404
catchments, 6 empty, median 786.5 ports, median 2.21 min, max 13.08 min, 1,106 routes, no orphan IDs).

Browser tests (headless Chrome, production build, sub-path URL):

- default view renders basemap + choropleth + 404 station dots; no console errors
- click map centre → tract panel: `Census Tract 2342`, 1.28 min, route 0.71 mi, supply and demand rows
- click station → `Venice Crossroads`, 2 ports, catchment = 590 tracts, map dims outside the set
- click `MINI of Monrovia` (empty catchment) → warning text, no exception
- measure switch to `ports_15min` → legend rebuilds with 0–1,600 gradient
- "all routes" toggle → 1,106 faint paths, default remains single-route
- chart brush → 17 tracts selected, map dims the rest, "Clear brush (17)" appears
- layout at 1600×950, 1280×800, 420×900 → no horizontal overflow; single column on mobile

Screenshots in `docs/figures/` were captured from the local production build at 1600×950. Recapture
from the public GitHub Pages URL before the paper is final.

## Why catchments look larger than a neighbourhood

A 15-minute catchment is *every* tract that can drive to the station in 15 minutes, not the tracts closest
to it. At free-flow speeds 15 minutes covers roughly 5–15 miles of road, so the median catchment holds 272
tracts and the largest holds 674 of 1,108 (61%); only about 1% of a typical catchment sits within 2 miles of
the station. This is a property of the measure, not a routing bug: the same per-tract drive times reproduce
the nearest-station results (median 2.21 min) and the 15-minute supply counts.

Because this is counter-intuitive on screen, the station panel now states the count as "590 of 1,108 (53%)"
with an explicit note, the layer is labelled "Station catchment (15 min)", and the Data & method panel
defines the term. If a reviewer expects a compact service area, that would be a different measure (tracts for
which this station is the nearest one); it is not what the assignment asks for and the precomputed data does
not contain it.

## Numbers for Reachability Results

From `docs/member2_stats.json` (regenerate with `python scripts/member2_paper_stats.py`):

- 1,108 tracts, 404 stations, 3,025 DC fast ports, median 4 ports per station
- drive time to nearest DCFC: median 2.21 min, p90 4.01, max 13.08
- 72.1% of tracts within 3 min, 95.4% within 5 min, 0.3% over 10 min
- ports reachable within 15 min: min 20, median 786.5, max 1,596 (≈80× spread)
- catchments: median 272 tracts per station, max 674, 6 empty
- route distance: median 1.24 mi, max 7.69 mi
- stations by network: Tesla 99, eVgo 74, ChargePoint 64, Electrify America 45, EVCS 36

Correlation (report honestly, it is not the naive expectation):

- travel time vs renter share: r = −0.46 (n = 1,101); vs multifamily 5+ share: r = −0.44 (n = 1,102)
- slowest decile (≥ 4.01 min): mean renter share 36.6%, mean multifamily 20.2%
- fastest decile: mean renter share 81.3%, mean multifamily 70.6%

Interpretation: drive-time access is strong almost everywhere and is *better* in renter-dense,
multifamily tracts, where stations cluster. The visible inequity is in the volume and capacity of
reachable supply (80× spread), not in raw proximity. Do not claim that renters have longer drive
times; the data contradicts it.

## What is left for Member 2

- Write "Design and Implementation" and "Reachability Results" in your own words from the decision
  list and numbers above (the course forbids AI-written paper prose, so this file is a fact sheet,
  not draft text).
- Recapture `docs/figures/` from the deployed URL once Member 4 publishes, and check the figure
  captions name the measure, mode, threshold, and source date.
- Confirm with Member 4 where the page sits in navigation, then delete or keep this file as
  documentation.
