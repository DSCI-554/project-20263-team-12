# ChargeReach LA — Member 3: primary challenge (need vs. supply)

> **Source notes, not paper text.** Like `README_MEMBER2.md`, this file records decisions, numbers,
> and references as bullets so the team can check facts. The course requires the paper, slides,
> narration and `SUBMISSION.md` to be written by students in their own words — turn these bullets
> into your own prose; do not paste them.

## 0. Where things are

| What | Where |
| --- | --- |
| Figma design (high-fidelity placeholder, 1600×950, same dark theme as the reachability page) | Figma file **"ChargeReach LA – Primary Challenge (Member 3)"** → frame *Primary – Need vs. Supply (1600×950)* |
| Computation script (standard library only) | `scripts/compute_renter_supply_2sfca.py` |
| Per-tract output for the future web page | `data/processed/la_tract_renter_supply.json` |
| Every number quoted below | `data/processed/primary_summary.json` |
| Static figures used while designing | `docs/member3/m3-*.png` (made by `scripts/render_primary_figures.py`) |

Re-run: `python scripts/compute_renter_supply_2sfca.py` (no extra installs).

## 1. The primary challenge

- Team-agreed scope (execution plan): *spatial mismatch between potential public fast-charging need and infrastructure coverage.*
- Why the reachability map alone cannot show it:
  - every one of the 1,108 tracts reaches a DCFC within 15 min (median 2.21 min), so proximity looks equitable;
  - renter-heavy tracts are actually *closer* (drive time vs renter share r = −0.46, Member 2 stats).
- What the map is missing: **the same ports are shared by every tract that can reach them.** Raw "ports within 15 min" counts the same port many times (the metadata already warns not to sum them).
- Visualization challenge, stated as a design problem:
  - show **two variables at once** (need and competition-adjusted supply) on one fine-grained choropleth, and
  - make visible **why the raw count misleads**, without changing the fixed mode/threshold (driving, 15 min, DC fast).

## 2. Users, task, scenario

- Users: city / utility EV-infrastructure planners (e.g. a LADOT or LADWP analyst) and equity advocates.
- Why renters: renters (especially in multifamily buildings) usually cannot install home chargers, so they rely on public charging (NREL 2021 report, see refs).
- Core tasks:
  1. find tracts where renter share is high **and** shared supply is low ("priority gap");
  2. check whether a tract that looks well served by raw counts is still well served after sharing;
  3. compare clusters (e.g. San Fernando Valley vs. Westlake/Koreatown).
- Scenario used in the Figma frame: an analyst toggles Raw → Shared, sees the red cluster in the Valley, clicks tract 1242.03, and reads that its raw count is 39% below the city median but shared supply is 58% below it → candidate for the next DCFC site.

## 3. Measure (method)

- Two-step floating catchment area (2SFCA, Luo & Wang 2003) on the team's existing 15-minute driving catchments (`station_catchments_15min.json`, Member 1).
  - Step 1, per station j: R_j = DC fast ports_j / Σ renter-occupied households of all city tracts in j's 15-min catchment.
  - Step 2, per tract i: A_i = Σ R_j over stations reachable from i in 15 min. Reported ×1,000 → **ports per 1,000 renter households**.
- Demand = ACS `renter_occupied_units` (B25003_003E), already in Member 1's tract file. Supply = AFDC `EV DC Fast Count`.
- Bivariate classes: terciles of renter share (<54.0%, 54.0–78.9%, ≥78.9%) × terciles of A (<1.93, 1.93–3.37, ≥3.37). Priority gap = top renter tercile × bottom supply tercile.
- Nothing about routing is recomputed: same network, same catchments, same fixed driving / 15 min / DC fast condition.

## 4. Numbers (from `primary_summary.json`)

- Tracts with a value: 1,100 of 1,108 (8 have no renter households / no renter share).
- Shared supply, ports per 1,000 renter households: p10 1.29 · median 2.64 · p90 5.87.
- Correlation with renter share:
  - raw ports within 15 min: **r = +0.55**
  - shared (2SFCA) supply: **r = −0.01**
- By renter-share quintile (median ÷ city median), raw vs shared:
  - 2–36%: 0.42 vs 0.77 · 37–60%: 0.84 vs 0.95 · 60–75%: 1.05 vs 1.00 · 75–88%: 1.16 vs 1.03 · 89–100%: 1.36 vs 1.07
  - i.e. the top quintile looks ~3.2× better served than the bottom on raw counts, ~1.4× after sharing.
- Priority gap: **93 tracts, 296,272 residents, 121,153 renter households**; 49 of 93 have centroids in a rough San Fernando Valley box (lat > 34.15, lon < −118.30) — say "about half", it is an approximate box, not an official boundary.
- Lowest shared supply among priority-gap tracts: 1012.22 (0.85), 1242.03 (1.11), 1224.10 (1.18), 1232.03 (1.20), 1253.10 (1.21), 1323.01 (1.21).

## 5. Design decisions (Figma frame)

1. **Bivariate 3×3 choropleth** (Trumbo 1981 principles): need on one hue axis (magenta/red), supply on another (cyan). Priority-gap cell is the most saturated red and outlined in the legend; red is reused for "worse" as on the reachability page.
2. **Raw ↔ Shared toggle** instead of a second map: same geometry, same legend, only the supply variable changes → the mismatch appears as a change, not as two maps to compare.
3. **"Why raw counts mislead" chart**: grouped bars by renter-share quintile, both series normalised to the city median, 1.0× line drawn → one glance shows the advantage collapsing.
4. **Priority list** sorted by lowest shared supply, bar with a city-median tick; selecting a row and clicking the map are linked (amber = selection, same as the reachability page).
5. Same header, badges (Driving · 15 min · DC Fast) and dark theme as Member 2's page; a tab bar ("1 Need vs. supply / 2 Reachability map") is the proposed navigation for Member 4.
6. Honesty cues on the frame: "Design mock · computed from team data, not yet interactive" tag; data-source line; footer note that shared ports are divided, never summed.

## 6. Limitations to discuss (not findings)

- 2SFCA demand includes **only City of LA tracts**; stations near the 10-mile buffer edge also serve people outside the city, so supply for edge tracts is **overstated** (edge effect). Mention as limitation / future work (add county tracts as demand).
- Binary 15-min catchment (no distance decay); a Gaussian or stepped 2SFCA is a future option.
- Renter share is a proxy for "no home charging"; it is not EV ownership. Real demand also depends on vehicle adoption, which is not in the data.
- Free-flow times, no queueing, outages, price, connector compatibility (inherits Member 1 limitations).
- Tercile classes are relative to LA tracts, not an absolute adequacy standard.

## 7. Related work — verified references

Each item: why it matters for *our* paper. BibTeX is in `docs/member3/references_member3.bib`.

| Key | Reference | Use in Related Work |
| --- | --- | --- |
| `luo2003measures` | Luo & Wang (2003). Measures of spatial accessibility to health care in a GIS environment: synthesis and a case study in the Chicago region. *Environment and Planning B* 30(6):865–884. | Origin of 2SFCA; our supply measure. |
| `hansen1959accessibility` | Hansen (1959). How accessibility shapes land use. *J. American Institute of Planners* 25(2):73–76. | Classic definition of accessibility (gravity-type). |
| `hsu2021public` | Hsu & Fingerman (2021). Public electric vehicle charger access disparities across race and income in California. *Transport Policy* 100:59–67. doi:10.1016/j.tranpol.2020.10.003 | Block-group EV charger inequity in CA; gap widest where multi-unit housing is high → motivates renter focus. |
| `kwon2023spatial` | Kwon & Tal (2023). Spatial equity analysis of DC fast charging infrastructure in urban and rural areas of California. EVS36. UCD-ITS-RP-23-67. | DCFC accessibility + 15-min drive + Gini; statewide, no renter demand, no interactive vis. |
| `chen_duan_2sfca_la` | Chen & Duan (USC Spatial Sciences Institute). A two-step floating catchment area (2SFCA) method to evaluate electric vehicle infrastructure accessibility in Los Angeles. SCAG-hosted poster/PDF (year not stated). | Closest prior work: 2SFCA for LA EV charging with DMV registrations as demand. Gap: we use renter households (home-charging constraint), DCFC only, road-network catchments, and a raw-vs-shared visual comparison. |
| `gao2025spatial` | Gao et al. (2025). Spatial accessibility to public EV charging infrastructure and multi-mechanism process of regional inequity in Greater Bay Area, China. *J. Transport Geography* 129:104455. doi:10.1016/j.jtrangeo.2025.104455 | Recent Gaussian-2SFCA EV study; shows "high-density/low-accessibility" pattern similar to ours. |
| `ge2021nrel` | Ge, Simeone, Duvall, Wood (2021). There's no place like home: residential parking, electrical access, and implications for the future of EV charging infrastructure. NREL/TP-5400-81065. | Evidence that many households (esp. renters/multifamily) lack home charging access. |
| `trumbo1981theory` | Trumbo (1981). A theory for coloring bivariate statistical maps. *The American Statistician* 35(4):220–226. | Design basis for the bivariate legend. |
| `osullivan2000isochrone` | O'Sullivan, Morrison & Shearer (2000). Using desktop GIS for the investigation of accessibility by public transport: an isochrone approach. *IJGIS* 14(1):85–104. | Isochrone / travel-time accessibility mapping (reachability side). |
| `jenny2018design` | Jenny et al. (2018, online 2017). Design principles for origin–destination flow maps. *Cartography and Geographic Information Science* 45(1):62–75. | Flow-map overplotting principles (reachability side). |
| `holten2006hierarchical` | Holten (2006). Hierarchical edge bundles. *IEEE TVCG* 12(5):741–748. | Edge bundling as an alternative overplotting strategy. |

Gap statement idea (put in your own words): prior EV-equity work measures access *or* counts chargers, mostly as static maps; none we found lets a viewer see, on the same map, how a raw proximity/count view and a shared-capacity view disagree for households that cannot charge at home.

## 8. Results plan (what the Primary Results subsection should contain)

- Figure: the Figma frame (export PNG) with caption naming measure, mode, threshold, data dates, "design placeholder".
- Table: the quintile raw-vs-shared values (section 4) or the 3×3 class counts/population (`bivariate_cells` in the summary JSON).
- Planned result statements to verify once implemented: r raw vs shared; number/population of priority-gap tracts; Valley cluster.
- Planned evaluation: usage scenario walk-through (section 2); optional sensitivity check with 10-min catchments.

## 9. Slides / video topics for Member 3 (write and narrate yourself)

- Problem & users (why renters, why "close" ≠ "enough").
- The primary contribution: shared-capacity measure + bivariate view + raw-vs-shared toggle.
- Show the Figma frame; point at the Valley cluster and tract 1242.03.

## 10. For Member 4 (integration)

- Embed the Figma frame as the "Need vs. supply" page/tab (pre-submission rule: a Figma placeholder, not a text TODO).
- Option A: exported PNG in `public/` + `<img>`; Option B: Figma embed iframe (file must be shared "Anyone with the link can view").
