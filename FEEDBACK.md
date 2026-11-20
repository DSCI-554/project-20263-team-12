# FEEDBACK

🌟 Excellent work — outstanding job overall!

**Raw Score:** 89

**Competitive Adjustment:** +11

**Final Adjusted Score:** 100

---

## Paper: Organization & Presentation (15 pts)
- Figures not properly formatted or lacking a caption (-0.5 pts)
- Tables not properly formatted or lacking a caption (-0.5 pts)

## Paper: Purpose & Contribution (20 pts)
- Primary challenge is not stated in the introduction as a visualization challenge, with why it is difficult (-1 pts)
- References are missing or not cited in LNCS format; related work must cite visualization work on the reachability challenge and on the primary challenge, and research on the primary application's topic (-1 pts)
- Limitations and future work are not thoughtfully discussed, including what was planned but not finished (-1 pts)

## Paper: Methodology & Implementation (20 pts)
- The implementation process is not well explained and justified, including the tools used to build the custom visualizations (e.g., deck.gl, D3) and how Vue/React and Bootstrap facilitate the display (-1 pts)
- The displays are not integrated into a custom dashboard: both challenges' views combined in one coordinated app (linked views, shared controls, Vue/React and Bootstrap layout), described and shown (-1 pts)
- Primary challenge design: the display does not fit the challenge, or the paper does not explain and justify it (pipeline, marks and encodings for the data types, color maps, legibility at the data's scale, interaction), -1 pt per element missing or weak (-2 pts).
- Primary challenge: Results do not show that the design addresses the challenge (figures, comparisons, measurements, integration in the app or dashboard), or a new display's validation is not discussed (-1 pts)
- Reachability challenge design: the map is not the required travel-time accessibility map with flow lines, or the paper does not explain and justify it (clinic-like resources with routes from each area to its closest ones, named administrative boundaries justified for the use case, the choropleth's encoding and how travel time is calculated, the road type and its travel-time encoding with same-color conflicts handled, legibility and interaction), -1 pt per element missing or weak (-2 pts).

## Project Repository (15 pts)
✅ Good job!

## Video Demo (15 pts)
✅ Good job!

## Presentation (15 pts)
✅ Good job!

## Grade details

- Graded commit: af31163 (2026-11-09 23:23)
- Organization — Sections — FULL CREDIT (0 pts deducted): All five sections appear in the standard order, with Results between Design & Implementation and Conclusion, and the subsections are short and sensible.
- Organization — Abstract length — FULL CREDIT (0 pts deducted): The abstract is about 151 words, within the 150–250 range.
- Organization — Keywords — FULL CREDIT (0 pts deducted): A Keywords line follows the abstract.
- Organization — Roadmap — FULL CREDIT (0 pts deducted): The last sentences of the introduction say what Sections 2 to 6 cover.
- Organization — Prose — FULL CREDIT (0 pts deducted): All sections are written in paragraphs with no bullet lists.
- Organization — Formatting — FULL CREDIT (0 pts deducted): The paper uses the LNCS single-column template, numbered sections, and the LNCS reference style.
- Organization — Outline — FULL CREDIT (0 pts deducted): The headings follow the standard outline.
- Organization — Figures and tables — FULL CREDIT (0 pts deducted): The paper has one figure (Fig. 1) and two tables (Tables 1 and 2).
- Organization — Placement — FULL CREDIT (0 pts deducted): Each figure and table sits at the top of a page, near the text that first refers to it.
- Organization — Figure format — DEDUCTION (-0.5 pts): Fig. 1 shrinks two dashboard screenshots so far that the legend, panel labels, and the bivariate color key cannot be read. The dark Figma view on the right also makes its colors hard to tell apart.
- Organization — Table format — DEDUCTION (-0.5 pts): In Table 1 the Records column runs into Key attributes ("3,025 ports location, DC fast ports"), so the columns are not clearly separated. The Date column is also crowded.
- Purpose — Purpose — FULL CREDIT (0 pts deducted): The introduction says the system is for planners and equity advocates, and why it matters: renters cannot charge at home, and raw charger counts ignore how many households share each charger.
- Purpose — Contributions — FULL CREDIT (0 pts deducted): Each of the two contributions is tied to a challenge: the deployed reachability view, and the primary view that sets renter share against shared supply.
- Purpose — Primary challenge statement — DEDUCTION (-1 pts): "The primary challenge is spatial mismatch" stands out as its own sentence. The introduction does not say which encodings the display needs, that shared supply must be computed, or why a stock chart or map cannot show it. Those details appear only later.
- Purpose — Reachability challenge statement — FULL CREDIT (0 pts deducted): The introduction states the challenge as legibility: 1,106 routes and 404 stations over a tract choropleth "collapse into a mesh". That is a clear visualization problem with a number behind it.
- Purpose — References — DEDUCTION (-1 pts): Related work for visualization of this kind of data is thin. Only one visualization work (Trumbo's bivariate maps) is cited for the primary display. The travel-time and flow-map works ([10], [6]) are named in one clause each, without how they compute or encode travel time. The research on EV charging equity is well covered ([2], [4], [5], [7], [8]).
- Purpose — Limitations and future work — DEDUCTION (-1 pts): The conclusion lists caveats (free-flow times, AFDC omissions, renter households as demand) in one sentence, without saying how they change what the map shows. Future work is one line ("implement the primary view, test a 10-minute threshold, add buffer demand") with no plan, even though the primary display is still a Figma placeholder.
- Methodology — Design process — FULL CREDIT (0 pts deducted): The paper justifies its choices against alternatives: fixed breaks instead of quantiles, on-demand routes instead of isochrones or flow maps, and terciles to keep the bivariate legend readable.
- Methodology — Implementation process — DEDUCTION (-1 pts): The pipeline (Python, OSMnx, NetworkX) and deck.gl/MapLibre/React are explained. The paper does not mention Bootstrap or how it supports the layout. It also does not say what draws the comparison chart.
- Methodology — Data — FULL CREDIT (0 pts deducted): Table 1 gives source, date, size, and key attributes for each dataset. The text describes the filtering and joins and discloses that free-flow speeds are estimated by road type.
- Methodology — Dashboard integration — DEDUCTION (-1 pts): Fig. 1 shows the two views separately, and the paper never describes how they sit in one app (tabs, shared controls, shared state across the two displays). React shared state is mentioned only for the reachability view.
- Methodology — Usage scenarios — FULL CREDIT (0 pts deducted): Section 5 has one subsection per challenge. In each, a planner selects a tract and sees the result: Tract 1242.03 as a candidate site, and Tract 2342's route and a station catchment.
- Methodology — Primary challenge design — DEDUCTION (-2 pts): The fit, the 2SFCA pipeline, and the bivariate encoding are explained. The color maps are justified only by "nine distinguishable colors" and red meaning worse access, with no mention of colorblind safety, and the legend cannot be read in Fig. 1. Legibility (overplotting, small tract marks) and interaction are described in one sentence and cannot be checked in the tiny figure.
- Methodology — Primary challenge complexity — FULL CREDIT (0 pts deducted): The paper discusses what must be computed (shared ports per 1,000 renter households), the buffer-edge gap that may overstate supply, and the snapshot date.
- Methodology — Primary challenge evidence — DEDUCTION (-1 pts): Table 2 and the correlations (r = +0.55 versus −0.01) show the effect of sharing supply. The paper does not discuss validating the new bivariate display, for example expert feedback, a small user study, or a comparison with the raw-counts map.
- Methodology — Reachability challenge design — DEDUCTION (-2 pts): The paper does not justify why census tracts are the right units for its users, and it does not say what areas beyond the threshold show. The road layer is one route drawn on demand. It is not colored by travel time on the choropleth scale, not merged into flows, and does not say how a route stays visible over same-colored tracts.
- Methodology — Reachability challenge complexity — FULL CREDIT (0 pts deducted): The paper discusses the 1,106 routes and 404 stations, the multi-source Dijkstra computation, the free-flow assumption, the missing reliability and queue data, and the snapshot date.
- Methodology — Reachability challenge evidence — FULL CREDIT (0 pts deducted): Fig. 1 (left) and Section 5.2 show the deployed map with a concrete route, a catchment, and summary statistics. A speed plausibility check supports the routing.
- Repository — Demo integration — FULL CREDIT (0 pts deducted): The site is one dashboard with two tabs, "Need vs. supply" (a Figma design preview) and "Reachability map", sharing one header and layout.
- Video — Title slide — FULL CREDIT (0 pts deducted): The video opens with a slide showing the project title and "Team 12".
- Video — Topic — FULL CREDIT (0 pts deducted): The narration explains that renters cannot charge at home, what the project asks, and that it is for city and utility EV planners.
- Video — Primary challenge — FULL CREDIT (0 pts deducted): The video shows the Figma primary view in the site and explains its axes and the red priority-gap area.
- Video — Reachability challenge — FULL CREDIT (0 pts deducted): The video shows the reachability map and explains snapping to the road network, free-flow times, the 5/10/15-minute counts, and route and catchment clicks.
- Video — Integration — FULL CREDIT (0 pts deducted): The video moves from the primary tab to the reachability tab in the same dashboard.
- Video — Other features — FULL CREDIT (0 pts deducted): The video shows tooltips, the route layer, the all-routes toggle, station catchments, and the comparison chart.

## Suggestions

- Organization — Sections: Introduction is Adequate: add one or two sentences saying which encodings each challenge needs and what must be computed. Related Work is Adequate: add the missing visualization works and say what each lacks. Conclusion is Weak: expand it into a short paragraph on limitations and their effect, and a concrete plan for the unfinished work.
- Organization — Figure format: Enlarge Fig. 1, or split it into two stacked full-width figures, so the legend, the panel labels, and the nine-color bivariate key can be read at print size. Lighten the Figma view's dark background.
- Organization — Table format: Widen the gaps in Table 1, for example by shortening "404 stations, 3,025 ports" or by splitting it into separate Stations and Ports columns, so Records no longer runs into Key attributes.
- Purpose — Primary challenge statement: Rewrite it as a visualization problem. For example: each tract is colored by renter share and by shared supply, which no dataset provides, so we compute 2SFCA over the road network. A bivariate map is needed because no stock chart shows both measures and how they change when supply is shared. The nine-color key must stay readable over 1,108 small tracts.
- Purpose — Reachability challenge statement: Add that each tract's color is its driving time to the closest station, which must be routed over the road network. Add that no stock map draws this together with routes. Then keep your legibility point: the route layer and the choropleth share one color scale and must stay readable.
- Purpose — References: Add at least one more visualization work on bivariate or need-versus-supply maps. Add two or more accessibility maps (choropleths of travel time to services with route layers), and say how they compute and encode travel time and how yours differs. Say in a sentence what each of [10] and [6] lacks that your map adds.
- Purpose — Limitations and future work: For each limitation (free-flow times, snapshot data, renters as a demand proxy, buffer-edge supply), say how it changes what the map shows. For future work, say how you will build the primary view (data, deck.gl layers, linking to the reachability tab) and how you will run the 10-minute test and add buffer demand.
- Methodology — Implementation process: Add one or two sentences on how Bootstrap supports the layout (responsive panels, tabs) and how React components share state. Also say which library draws the comparison chart.
- Methodology — Dashboard integration: Describe how the two tabs share header, layout, and state, and what links them (for example a selected tract carried between views). Add an overview figure of the whole app.
- Methodology — Primary challenge design: Say why the bivariate palette is colorblind-safe, or change it, and give the legend and class breaks in a readable figure. Add a sentence on how 1,108 tracts stay legible and what interactions (toggle, ranked list, brushing) support the planner's task.
- Methodology — Primary challenge evidence: Once the primary view is built, replace the Figma placeholder with a screenshot. Add a planned validation, such as a small study or expert feedback comparing the bivariate shared-supply map with a raw-counts map for finding underserved tracts.
- Methodology — Reachability challenge design (Units): Name census tracts (TIGER/Line 2024) and say why tracts, rather than block groups, show the neighborhood differences that planners act on.
- Methodology — Reachability challenge design (Road layer): The clinic map colors routes by travel time on the same scale as the areas and merges routes into flows. Say which road network you use and why, color the route layer with your choropleth ramp, and say how a route stays visible over a same-colored tract (a halo or casing). Show this in a figure.
- Video — Visibility: the video is unlisted, which is accepted only for the pre-submission. Make it public on YouTube for the final submission: an unlisted video then loses all the video points.
- Presentation — Length: the deck has 9 slides, too many for a 5-minute presentation and demo. Narrow it to about 8 slides for the 5 minutes, and keep the rest after the closing slide as backup for questions.

> *Note: The competitive adjustment normalizes scores relative to the top performing projects in the cohort.*