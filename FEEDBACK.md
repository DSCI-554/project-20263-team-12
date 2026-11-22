# FEEDBACK

🌟 Excellent work — outstanding job overall!

**Raw Score:** 88

**Competitive Adjustment:** +7.5

**Final Adjusted Score:** 95.5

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
- Primary challenge: the aspects that add complexity (data scale, what must be computed for each layer, data that changes over time, data gaps) and how the design handles them are not discussed (-1 pts)
- Primary challenge: Results do not show that the design addresses the challenge (figures, comparisons, measurements, integration in the app or dashboard), or a new display's validation is not discussed (-1 pts)
- Reachability challenge design: the map is not the required travel-time accessibility map with flow lines, or the paper does not explain and justify it (clinic-like resources with routes from each area to its closest ones, named administrative boundaries justified for the use case, the choropleth's encoding and how travel time is calculated, the road type and its travel-time encoding with same-color conflicts handled, legibility and interaction), -1 pt per element missing or weak (-2 pts).

## Project Repository (15 pts)
✅ Good job!

## Video Demo (15 pts)
✅ Good job!

## Presentation (15 pts)
✅ Good job!

## Grade details

- Graded commit: fad48e5 (2026-11-21 16:08)
- Organization — Sections — FULL CREDIT (0 pts deducted): All five sections appear in the standard order, with a separate Data section and a Results section, and there are no unnecessary sub-subsections.
- Organization — Abstract length — FULL CREDIT (0 pts deducted): The abstract is about 151 words, within the 150–250 range.
- Organization — Keywords — FULL CREDIT (0 pts deducted): A Keywords line follows the abstract.
- Organization — Roadmap — FULL CREDIT (0 pts deducted): The last sentences of the introduction say what Sections 2 to 6 cover.
- Organization — Prose — FULL CREDIT (0 pts deducted): All sections are written in paragraphs, with no bullet lists carrying content.
- Organization — Formatting — FULL CREDIT (0 pts deducted): The paper uses the single-column LNCS layout with running section numbers and LNCS-style references.
- Organization — Outline — FULL CREDIT (0 pts deducted): The headings follow the standard outline.
- Organization — Figures and tables — FULL CREDIT (0 pts deducted): The paper has one figure and two tables, all captioned.
- Organization — Placement — FULL CREDIT (0 pts deducted): Fig. 1, Table 1 and Table 2 sit at the top of a page, near where they are first referenced.
- Organization — Figure format — DEDUCTION (-0.5 pts): Fig. 1 packs two screenshots into one row, so the legend, panel text and the colors of the Figma view cannot be read at print size.
- Organization — Table format — DEDUCTION (-0.5 pts): The columns of both tables run together (for example "404 stations, 3,025 ports" touches the next column in Table 1, and the Table 2 headers nearly touch). Table 2 does not say in its headers which ratio each value is.
- Purpose — Purpose — FULL CREDIT (0 pts deducted): The introduction explains that renters cannot charge at home and depend on public DC fast charging. It also says planners judge access by distance or raw counts, so the purpose and audience are clear.
- Purpose — Contributions — FULL CREDIT (0 pts deducted): The two contributions each say what was built and for which view: the deployed reachability view, and the designed renter-versus-shared-supply view.
- Purpose — Primary challenge statement — DEDUCTION (-1 pts): The introduction names "spatial mismatch" as the primary challenge. It does not explain why it is hard: it does not name the encodings or say that shared supply must be computed, and it does not say why a stock chart cannot show it.
- Purpose — Reachability challenge statement — FULL CREDIT (0 pts deducted): The introduction states the legibility problem with numbers: 1,106 routes and 404 stations over a tract choropleth become a mesh that hides both.
- Purpose — References — DEDUCTION (-1 pts): The related work covers the topic and the isochrone and flow-map forms in a sentence each. For the primary challenge, only one visualization work (the bivariate-map paper) is cited, and no existing EV-charging or access maps are discussed. Nothing covers travel-time research such as traffic or congestion.
- Purpose — Limitations and future work — DEDUCTION (-1 pts): The conclusion lists limitations (free-flow times, reliability and queues, renter households as a proxy for demand) in one sentence without their effect on what the maps show. Future work does not say how the unbuilt primary view will be completed.
- Methodology — Design process — FULL CREDIT (0 pts deducted): The paper justifies fixed breaks over quantiles, tercile classes, and a station catchment shown as highlighted tracts instead of overlapping isochrones.
- Methodology — Implementation process — DEDUCTION (-1 pts): The pipeline (Python, OSMnx, NetworkX) and deck.gl, MapLibre and React are explained. Bootstrap is never mentioned, and one or two sentences on how React and Bootstrap support the layout would complete it.
- Methodology — Data — FULL CREDIT (0 pts deducted): Table 1 gives each source with date, size and attributes, the cleaning steps are described, and the estimated free-flow speeds come with a plausibility check.
- Methodology — Dashboard integration — DEDUCTION (-1 pts): The paper describes linking inside the reachability view only, and Fig. 1 shows the two views separately. It does not describe how the two displays work together in one app.
- Methodology — Usage scenarios — FULL CREDIT (0 pts deducted): Each challenge has a subsection with a planner task: picking an underserved tract for a new station, and clicking a tract and then a station.
- Methodology — Primary challenge design — DEDUCTION (-2 pts): The 2SFCA pipeline, the bivariate encoding and the display's fit are explained. The color scale is not justified for colorblind readers, and legibility of the tract-level map and its interaction are only briefly covered and unreadable in the figure.
- Methodology — Primary challenge complexity — DEDUCTION (-1 pts): Beyond one sentence on buffer-edge supply, the paper does not discuss the scale of the 2SFCA computation, change over time, or data gaps and how the design handles them.
- Methodology — Primary challenge evidence — DEDUCTION (-1 pts): The evidence is a Figma screenshot and Table 2. The paper does not discuss how the new bivariate display will be validated against existing displays, for example by expert feedback or a small user study.
- Methodology — Reachability challenge design — DEDUCTION (-2 pts): The map fits the required type (many stations, routes from each tract to its nearest one, a sequential classed choropleth with a justified mode, threshold and calculation). Census tracts are named but not justified. The road network is not justified, the road encoding is not tied to travel time, and the same-color conflict is not addressed.
- Methodology — Reachability challenge complexity — FULL CREDIT (0 pts deducted): The paper handles route overplotting with on-demand routes and discloses free-flow times, the November 2026 station snapshot and the omission of reliability and queues.
- Methodology — Reachability challenge evidence — FULL CREDIT (0 pts deducted): Fig. 1 (left) shows the deployed map with a selected route, and Section 5.2 reports measurements (median 2.21 min, 95.4% within 5 min, 272-tract catchment).
- Repository — Demo integration — FULL CREDIT (0 pts deducted): The site is one dashboard with two tabs, "Need vs. supply" (design preview) and "Reachability map", under shared header controls.
- Video — Title slide — FULL CREDIT (0 pts deducted): The video opens with a title slide showing the project title and "Team 12".
- Video — Topic — FULL CREDIT (0 pts deducted): The narration explains why renters depend on public fast charging, the question asked, and that the audience is city and utility EV planners.
- Video — Primary challenge — FULL CREDIT (0 pts deducted): The video shows the Figma design inside the site while the narration explains the axes and the priority-gap cell.
- Video — Reachability challenge — FULL CREDIT (0 pts deducted): The video shows the map and explains snapping to the road network, free-flow travel times and the 5, 10 and 15 minute counts.
- Video — Integration — FULL CREDIT (0 pts deducted): The video moves from the Need vs. supply tab to the Reachability map tab in the same dashboard.
- Video — Other features — FULL CREDIT (0 pts deducted): The video shows tract and station clicks, tooltips, the all-routes layer toggle, catchments and the scatter chart.

## Suggestions

- Organization — Sections: The Introduction, Related Work, Design & Implementation and Results sections are adequate but thin, so add the missing pieces named in the items below. The Conclusion is weak: it covers limitations and next steps in only a few sentences.
- Organization — Figure format: Fig. 1 packs two screenshots into one row, so the legend, panel text and colors cannot be read at print size. Give each view its own larger figure, or crop to the map and legend.
- Organization — Table format: The columns of Tables 1 and 2 run together. Add column spacing, and say in the Table 2 headers or caption what each ratio is.
- Purpose — Primary challenge statement: Your introduction does not say why showing need and shared supply on one map is hard, which encodings must be computed, or why a stock chart does not show them. For example, in the clinic accessibility map, the challenge is showing each area's travel time to its closest clinics. Those times are in no dataset, so they are computed by routing, and the routes share the areas' color scale, so the roads and areas must stay legible together.
- Purpose — Reachability challenge statement: Your introduction does not say that the drive times and routes are computed, or why no stock map draws them. For example, in the clinic accessibility map, the challenge is showing each area's travel time to its closest clinics. Those times are in no dataset, so they are computed by routing, and the routes share the areas' color scale, so the roads and areas must stay legible together.
- Purpose — References: For visualization work on the primary challenge, add works that visualize EV-charging or service-access equity, and say what each does and what it lacks. For the reachability model, add research on travel time under traffic or time-dependent routing. Discuss the accessibility and flow maps you cite by how they compute and encode travel time, compared with your own.
- Purpose — Limitations and future work: Say what each limitation does to what the maps show, for example how free-flow times change which tracts look well served. For the unbuilt primary view, say how you will complete it (data, computation, design), and likewise for the 10-minute test and the buffer-tract demand.
- Methodology — Implementation process: Add one or two sentences on how React and Bootstrap support the dashboard (components per view, shared state, responsive layout).
- Methodology — Dashboard integration: Describe how the two views will be combined in one app, with shared controls or selections, and show an overview figure of the whole dashboard.
- Methodology — Usage scenarios: The primary scenario rests on a Figma placeholder. In the final, walk through the deployed primary view step by step with figures, and extend the reachability scenario with its own figures.
- Methodology — Primary challenge design: Justify the bivariate color scale for colorblind readers and explain the choice of classes. Describe how the view stays legible across 1,108 small tracts and which interactions support the planner's task, in a figure large enough to read.
- Methodology — Primary challenge complexity: Discuss the scale of the 2SFCA computation, how the view would be refreshed when stations or ACS data change, and how data gaps or uncertainty appear in the display.
- Methodology — Primary challenge evidence: Plan or report a validation of the bivariate display, such as a comparison with a side-by-side raw-count map, expert feedback from planners, or a small user study.
- Methodology — Reachability challenge design (units): Your paper does not justify the choice of census tracts over other areas. For example, tracts are the smallest units with reliable population counts for the area.
- Methodology — Reachability challenge design (road layer): Your road layer does not follow the clinic accessibility map for the road encoding: in the clinic map, the roads from each area to its closest clinics are colored by travel time on the same scale as the areas, and stay visible where they cross an area of the same color. The paper also does not justify the choice of network. For example, drivers to a clinic use arterials and highways, while trails do not reach one.
- Methodology — Demo integration: The "Need vs. supply" tab is a Figma preview. In the final, make it a working display in the same dashboard.
- Video — Visibility: the video is unlisted, which is accepted only for the pre-submission. Make it public on YouTube for the final submission: an unlisted video then loses all the video points.
- Video — Primary challenge: The primary view is shown as a Figma design. In the final, show the working display in the site and explain how its supply values were computed.
- Presentation — Length: the deck has 9 slides, too many for a 5-minute presentation and demo. Narrow it to about 8 slides for the 5 minutes, and keep the rest after the closing slide as backup for questions.

> *Note: The competitive adjustment normalizes scores relative to the top performing projects in the cohort.*