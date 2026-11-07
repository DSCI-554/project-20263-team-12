# ChargeReach LA

Public DC fast-charging need, shared supply and driving reachability in the City of Los Angeles.
The React application lives at the repository root and uses Bootstrap, deck.gl and MapLibre.

## Run locally

Use the latest Node.js LTS (`nvm install && nvm use`, if nvm is installed).

```bash
npm ci
npm run dev
```

Open the Local URL printed by Vite (normally `http://localhost:5173/project-20263-team-12/`).
The predev and prebuild hooks copy seven processed files into `public/data/`; Python routing and
API keys are not required to run the frontend. Do not edit generated `public/data/` copies.

```bash
npm run check        # copy assets, validate both datasets, build production output
npm run preview      # serve dist at the printed repository-subpath URL
```

## Pages and usage

- **Reachability map** (`#reachability`, default): Member 2’s interactive tract choropleth,
  metric legend, capacity-sized station points, nearest-station routes, station catchments,
  layer switches and linked comparison chart. Click a tract for its route or a station for its
  catchment; reset selection and view with the existing controls. All routes remain off by default.
- **Need vs. supply** (`#need-supply`): Member 3’s actual Figma frame exported at 2× resolution,
  embedded as a clearly labelled static design preview for pre-submission. Its internal controls
  are not implemented. Click the image for full resolution or follow the original Figma link.
- Navigation uses URL hashes so direct links, refresh, back and forward work on GitHub Pages.
  Switching pages preserves map state. Data & method opens the shared explanation.

## Data and interpretation

| Asset in `data/processed/` | Use |
| --- | --- |
| `la_census_tracts_access_metrics.geojson` | 1,108 tract polygons, ACS context and reachability |
| `la_dcfc_stations_snapped.geojson` | 404 public/open DCFC stations |
| `la_tract_nearest_dcfc_routes.geojson` | 1,106 nearest-station route geometries |
| `station_catchments_15min.json` | 404 catchments; six have no LA tracts |
| `la_city_boundary.geojson` | City boundary outline |
| `la_tract_renter_supply.json` | Member 3’s 2SFCA data, preserved for future implementation |
| `primary_summary.json` | Member 3’s computed summary |

The two missing route geometries correspond to origins snapped to a station node with zero network
travel time. Origins are internal representative points, not population-weighted centroids.
All 1,108 tracts reach a station within 15 minutes, but reachable capacity varies. Travel times
are estimated free-flow driving times, with no queues, outages or live traffic. Reachable ports
must not be summed across tracts. 2SFCA uses only LA renter households as demand and can overstate
supply near the study boundary. See [data metadata](data/metadata.md) for provenance and limitations.

## Structure and integration ownership

```text
src/App.jsx                    Shared header, method panel and hash navigation
src/pages/ReachabilityPage.jsx  Member 2’s interactive map workspace
src/pages/PrimaryPage.jsx       Member 4’s integration of Member 3’s Figma export
src/components/                Member 2’s map, legend, controls, details and chart
src/lib/                       Reachability loader and encodings
public/design/                 Tracked Figma PNG (no Figma account needed to view it)
public/data/                   Generated web assets, ignored by Git
scripts/copy_web_data.mjs       Asset allowlist; excludes raw datasets and network cache
scripts/validate_*_data.mjs     Reachability targets and primary-data join validation
.github/workflows/deploy.yml    CI checks and GitHub Pages deployment
```

The integration branch combines `member2-reachability-map` and `member3-primary`. Their method,
results and design notes remain in `README_MEMBER2.md` and `docs/member3/README_MEMBER3.md`.
MapLibre 6 uses an explicit Vite worker URL; scoped deck.gl dependencies avoid unused loaders.

## GitHub Pages deployment

1. In the repository’s **Settings → Pages**, select **GitHub Actions** as the build source.
2. Push `member4-integration` and open a PR into `main`. Its build validates both data exports and
   produces the repository-subpath bundle without changing the public website.
3. Merge the reviewed integration into `main`. The same workflow publishes the build.
4. Confirm the deployment succeeds in Actions and open the URL returned by the deployment.

Public demonstration: [ChargeReach LA](https://dsci-554.github.io/project-20263-team-12/).
Deployment has been verified on GitHub Pages. Every data/design URL uses
`import.meta.env.BASE_URL`; the workflow supplies the repository name. For another hosting root,
set `VITE_BASE=/` when building. No deployment token belongs in source control.

Workflow configuration follows [Vite’s GitHub Pages guidance](https://vite.dev/guide/static-deploy).
Map integration follows [react-map-gl’s MapLibre instructions](https://visgl.github.io/react-map-gl/docs/get-started).

## Design provenance

Original: [Member 3’s Need vs. supply frame](https://www.figma.com/design/l6pUPGYp7gmgnmVtHfBrcu/ChargeReach-LA?node-id=3-2).
`public/design/primary-challenge.png` is the original PNG exported at 2× (3200×1900), not a recreated
mockup. Re-export this frame to update the preview. The image is illustrative; the primary page
remains a Figma placeholder until the team implements those interactions.

## Remaining student-authored artifacts

The paper, presentation, recorded video/narration, personal contribution entries and submission
links still need to be completed by the students. The verified demonstration URL is filled in
`SUBMISSION.md`; contribution entries and the other artifact links remain for students to complete. This README documents software setup and integration, not submission prose.
