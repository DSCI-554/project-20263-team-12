# FEEDBACK

🌟 Excellent work — outstanding job overall!

**Raw Score:** 86

**Competitive Adjustment:** +10.5

**Final Adjusted Score:** 96.5

---

## 1. Paper: Organization & Presentation (15 pts)
- Figures or tables not properly formatted or lacking a caption (-0.5 pts)
- Tables not properly formatted or lacking a caption (-0.5 pts)

## 2. Paper: Purpose & Contribution (20 pts)
- References are missing or not cited in LNCS format; related work must cite visualization work on the reachability challenge and on the primary challenge, and research on the primary application's topic (-1 pts)
- Limitations and future work are not thoughtfully discussed, including what was planned but not finished (-1 pts)

## 3. Paper: Methodology & Implementation (20 pts)
- The displays are not integrated into a custom dashboard: both challenges' views combined in one coordinated app (linked views, shared controls, Vue/React and Bootstrap layout), described and shown (-1 pts)
- Primary challenge design: the display does not fit the challenge, or the paper does not explain and justify it (pipeline, marks and encodings for the data types, color maps, legibility at the data's scale, interaction), -1 pt per element missing or weak (-2 pts).
- Primary challenge: the aspects that add complexity (data scale, what must be computed for each layer, data that changes over time, data gaps) and how the design handles them are not discussed (-1 pts)
- Primary challenge: Results do not show that the design addresses the challenge (figures, comparisons, measurements, integration in the app or dashboard), or a new display's validation is not discussed (-1 pts)
- Reachability challenge design: the map is not the required travel-time accessibility map with flow lines, or the paper does not explain and justify it (routing to the nearest destination, administrative units fine enough to show structure, choropleth color map and classes, the route or flow layer and its encoding, overplotting and legibility), -1 pt per element missing or weak (-1 pts).

## 4. Project Repository (15 pts)
- Raw or downloaded data committed, now or in git history, instead of being fetched from the source or copied from cloud storage when doing the analysis (-5 pts)

## 5. Video Demo (15 pts)
- Video does not show and explain the site's other features (-1 pts)

## 6. Presentation (15 pts)
✅ Good job!

## Grade details

- Graded commit: af31163 (2026-11-09 23:23)
- Step 1 Sections — FULL CREDIT (0 pts deducted): Abstract, Introduction, Related Work, Data, Design and Implementation, Usage Scenarios and Results, and Conclusion all appear in a sensible order, and the only subsections (4.1, 4.2, 5.1, 5.2) are substantial.
- Step 1 Abstract length — FULL CREDIT (0 pts deducted): The abstract is about 153 words, within the 150–250 range.
- Step 1 Keywords — FULL CREDIT (0 pts deducted): A Keywords line follows the abstract.
- Step 1 Roadmap — FULL CREDIT (0 pts deducted): The last sentences of the introduction say what Sections 2 to 6 cover.
- Step 1 Prose — FULL CREDIT (0 pts deducted): Every section is written in paragraphs, with no bullet lists.
- Step 1 Formatting — FULL CREDIT (0 pts deducted): The manuscript follows the LNCS single-column template with running section numbers and the LNCS reference style.
- Step 1 Outline — FULL CREDIT (0 pts deducted): The headings follow the standard outline.
- Step 1 Figures and tables — FULL CREDIT (0 pts deducted): The paper has one captioned figure (Fig. 1) and two captioned tables (Tables 1 and 2).
- Step 1 Placement — FULL CREDIT (0 pts deducted): Table 1, Fig. 1 and Table 2 each appear at the top of a page, close to where they are first referenced.
- Step 1 Figure format — DEDUCTION (-0.5 pts): Fig. 1 has a numbered caption and is referenced, but both panels are shrunk so far that the detail panel, the legend and the Figma labels cannot be read at print size, and the dark map colors are hard to tell apart.
- Step 1 Table format — DEDUCTION (-0.5 pts): Tables are captioned above, use no vertical rules, and are referenced. In Table 1 the Records column ("404 stations, 3,025 ports") runs straight into Key attributes, and the Table 2 column headers are crowded together, so the columns need more separation.
- Step 2 Purpose — FULL CREDIT (0 pts deducted): The introduction says the system shows whether public fast-charging serves renters and multi-unit residents, for planners and equity advocates, and why that matters.
- Step 2 Contributions — FULL CREDIT (0 pts deducted): The introduction names two contributions, the deployed reachability view (linking choropleth, on-demand routes, catchments and chart) and the primary view design (renter share against shared supply), and ties each to its challenge.
- Step 2 Primary challenge statement — FULL CREDIT (0 pts deducted): "The primary challenge is spatial mismatch: demand and supply must be read on one map, and the picture changes once supply is divided among the people who can reach it" sets the challenge apart and says why raw counts mislead.
- Step 2 Reachability challenge statement — FULL CREDIT (0 pts deducted): "The reachability challenge is legibility: 1,106 routes and 404 stations drawn over a tract-level choropleth collapse into a mesh that hides both" names a clear visualization problem and its scale.
- Step 2 References — DEDUCTION (-1 pts): Reachability visualization is covered by O'Sullivan [10] and Jenny et al. [6], and the topic research by [2, 4, 5, 7, 8]. Primary-challenge visualization rests on a single work, Trumbo's 1981 bivariate-map paper [11], so a second visualization reference is needed.
- Step 2 Limitations and future work — DEDUCTION (-1 pts): The Conclusion lists limitations and next steps in two sentences. It does not say how the primary view will be built, how the 10-minute threshold will be tested, or what changes when buffer-tract demand is added.
- Step 3 Design process — FULL CREDIT (0 pts deducted): The paper justifies fixed breaks over quantiles (90th percentile is 4 min), highlighted tracts over overlapping isochrones, on-demand routes over dense flow lines, and terciles for the bivariate legend.
- Step 3 Implementation process — FULL CREDIT (0 pts deducted): The pipeline (OSMnx, NetworkX, multi-source Dijkstra on the reversed graph) is described, and deck.gl, MapLibre and React are each given a reason.
- Step 3 Data — FULL CREDIT (0 pts deducted): Table 1 gives source, date, size and attributes for each dataset. Section 3 covers filtering and joins, and Section 4.1 discloses the estimated free-flow speeds with a plausibility check.
- Step 3 Dashboard integration — DEDUCTION (-1 pts): Fig. 1 shows the deployed reachability view beside the Figma primary view, but the paper never says how the two live in one app (tabs, shared controls, shared state across both views). Only the reachability view's internal linking is described.
- Step 3 Usage scenarios — FULL CREDIT (0 pts deducted): Section 5 has one subsection per challenge, each with a planner scenario (selecting Tract 1242.03; clicking Tract 2342 and then a station) and what it reveals.
- Step 3 Primary challenge design — DEDUCTION (-2 pts): The bivariate choropleth fits the challenge, and the 2SFCA pipeline and the tercile encoding are explained. The color scale is not argued to be colorblind-safe or perceptually ordered, and clutter at 1,108 tracts and the interaction are not discussed beyond a list of features.
- Step 3 Primary challenge complexity — DEDUCTION (-1 pts): Beyond a note that supply near the buffer edge may be overstated, the paper does not discuss data scale, per-layer computation cost, how the display would be refreshed, or data gaps for the primary view.
- Step 3 Primary challenge evidence — DEDUCTION (-1 pts): Table 2 and the Figma placeholder support the finding, but the paper does not discuss how the new bivariate display will be validated against a simpler display for the same task (side by side, expert feedback or a small user study).
- Step 3 Reachability challenge design — DEDUCTION (-1 pts): Routing to the nearest station, tract units, the pale-to-red classes and the 15-minute driving threshold are well justified. The route layer shows only one route per click, drawn along streets. It is never merged into flows and its encoding is not specified, and the paper chooses not to follow flow-map principles.
- Step 3 Reachability challenge complexity — FULL CREDIT (0 pts deducted): The paper covers the number of routes and stations, the multi-source Dijkstra computation, the free-flow speed estimate, the November 2026 snapshot, and that availability, price and queues are not modeled.
- Step 3 Reachability challenge evidence — FULL CREDIT (0 pts deducted): Fig. 1 (left) and Section 5.2 report concrete findings (median 2.21 min, 95.4% within five minutes, 20 to 1,596 ports, r = −0.46), and a plausibility check supports the travel times.
- Step 4 Raw or downloaded data committed, now or in git history, instead of being fetched from the source or copied from cloud storage when doing the analysis (-5 pts) — 15 raw or oversized data file(s) in the git history (all branches but gh-pages) (72.8 MB in all; .git is 51.5 MB): data/raw/tl_2024_06_tract/tl_2024_06_tract.shp (49.2 MB, not on the graded commit but still in history); data/raw/tl_2024_06_place/tl_2024_06_place.shp (14.6 MB, not on the graded commit but still in history); data/raw/alt_fuel_stations_110526.csv (6.7 MB, not on the graded commit but still in history); data/raw/tl_2024_06_tract/tl_2024_06_tract.dbf (1.1 MB, not on the graded commit but still in history); data/raw/tl_2024_06_place/tl_2024_06_place.dbf (476 KB, not on the graded commit but still in history); data/raw/acs_2024_la_county_tracts.csv (404 KB, not on the graded commit but still in history); data/raw/EV_Chargers_Last_updated_10-15-2026_ada.xlsx (88 KB, not on the graded commit but still in history); data/raw/tl_2024_06_tract/tl_2024_06_tract.shx (71 KB, not on the graded commit but still in history); ...
- Step 4 Demo integration — FULL CREDIT (0 pts deducted): The site is one dashboard with tabs "01 Need vs. supply (Design preview)" and "02 Reachability map", sharing the header and controls.
- Step 5 Title slide — FULL CREDIT (0 pts deducted): The first frames show the title "ChargeReach LA: Mapping Access to Public Fast-Charging Infrastructure" and "Team 12".
- Step 5 Topic — FULL CREDIT (0 pts deducted): The narration explains that renters often cannot charge at home, asks whether public fast charging reaches those who need it, and names planners (LADOT, LADWP) and equity advocates as the audience.
- Step 5 Primary challenge — FULL CREDIT (0 pts deducted): The video shows the Figma primary view in the site and explains the legend axes and the red priority-gap cell.
- Step 5 Reachability challenge — FULL CREDIT (0 pts deducted): The video shows the live map with routes, and the narration covers snapping to the road network, free-flow travel times, and the 5, 10 and 15 minute reach.
- Step 5 Integration — FULL CREDIT (0 pts deducted): The video moves from the Need vs. supply tab to the Reachability map tab within the same dashboard.
- Step 5 Other features — DEDUCTION (-1 pts): The video briefly shows the layer toggles, the all-routes layer, zooming and the comparison chart, but the narration never explains them. Say what each does and what the user learns from it.

## Suggestions

- Step 1 Figure format: Enlarge Fig. 1 to full text width and stack the two panels, or use cropped, higher-resolution screenshots, so the legend, panel text and Figma labels can be read in print.
- Step 1 Table format: Add column space or shorten the entries in Table 1 (for example, split "404 stations, 3,025 ports" into separate Stations and Ports columns). Add units to the Table 2 headers, such as ports per 1,000 renter households.
- Step 2 Contributions: The contributions are acceptable, but make the visual novelty explicit. For example, say that the bivariate map with a raw/shared toggle is new for showing need against shared supply.
- Step 2 References: Add at least one more visualization paper on bivariate or need-versus-supply maps, such as equity or access mapping with bivariate choropleths, and discuss in a sentence what it lacks. Also consider more accessibility-map and flow-map work in the Related Work for the reachability map.
- Step 2 Limitations and future work: Expand the Conclusion with the effect of each limitation on the map (for example, how free-flow times shift the 15-minute catchments and the 93 underserved tracts). Give a concrete plan for the primary view: the data feed, a deck.gl bivariate layer, and the toggle and ranked list wired to the existing React state.
- Step 3 Implementation process: Add one or two sentences on how Bootstrap supports the layout and responsiveness, and what draws the comparison chart (D3 or other). Say whether Gen AI was used in coding or design.
- Step 3 Dashboard integration: Describe in one or two sentences how the two tabs share header controls and state, and what linking the final will have (for example, selecting a tract in the primary view highlighting its route in the reachability view). Show the whole app in a figure.
- Step 3 Usage scenarios: Both scenarios are present but short. In the final, walk through each in numbered steps with a figure per step, and show the primary view in the deployed site instead of Figma.
- Step 3 Primary challenge design: In Section 4.2 or 5.1, justify the tercile bivariate palette as colorblind-safe and perceptually ordered, state the break choices, and explain how 1,108 tracts and interaction (toggle, brushing, ranked list) stay legible. Make sure the final figure is readable.
- Step 3 Primary challenge complexity: Add a short paragraph on the scale of the 2SFCA computation (stations × tracts), what is precomputed, how the data would be refreshed as AFDC or ACS change, and how missing or suppressed ACS tracts are shown.
- Step 3 Primary challenge evidence: Describe a planned validation, for example a small side-by-side with a single-variable map or an expert planner review, and add the real deployed screenshot for the primary view in the final.
- Step 3 Reachability challenge design: Add a flow layer where the routes from tracts to their nearest stations are merged and thinned, with width or color showing how many tracts use each segment, and say what a line means. Alternatively, explain how the on-demand route layer meets the required flow-line map.
- Step 5 Visibility: the video is unlisted, which is accepted only for the pre-submission. Make it public on YouTube for the final submission: an unlisted video then loses all the video points.
- Step 6 Length: the deck has 9 slides, too many for a 5-minute presentation and demo. Narrow it to about 8 slides for the 5 minutes, and keep the rest after the closing slide as backup for questions.

> *Note: The competitive adjustment normalizes scores relative to the top performing projects in the cohort.*