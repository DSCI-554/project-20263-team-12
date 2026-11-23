# FEEDBACK

**Raw Score:** 84.5

**Competitive Adjustment:** +1.5

**Final Adjusted Score:** 86

---

## Paper: Organization & Presentation (15 pts)
- No roadmap paragraph (-1 pts)
- Figures not properly formatted or lacking a caption (-0.5 pts)

## Paper: Purpose & Contribution (20 pts)
- Purpose is not clearly articulated (-1 pts)
- Visualization contributions are not clearly articulated, each tied to the challenge it answers (-2 pts)
- References are missing or not cited in LNCS format; related work must cite visualization work on the reachability challenge and on the primary challenge, and research on the primary application's topic (-1 pts)
- Limitations and future work are not thoughtfully discussed, including what was planned but not finished (-1 pts)

## Paper: Methodology & Implementation (20 pts)
- The design process is not well explained and justified (-1 pts)
- The implementation process is not well explained and justified, including the tools used to build the custom visualizations (e.g., deck.gl, D3) and how Vue/React and Bootstrap facilitate the display (-1 pts)
- The displays are not integrated into a custom dashboard: both challenges' views combined in one coordinated app (linked views, shared controls, Vue/React and Bootstrap layout), described and shown (-1 pts)
- Primary challenge design: the display does not fit the challenge, or the paper does not explain and justify it (pipeline, marks and encodings for the data types, color maps, legibility at the data's scale, interaction), -1 pt per element missing or weak (-2 pts).
- Reachability challenge design: the map is not the required travel-time accessibility map with flow lines, or the paper does not explain and justify it (clinic-like resources with routes from each area to its closest ones, named administrative boundaries justified for the use case, the choropleth's encoding and how travel time is calculated, the road type and its travel-time encoding with same-color conflicts handled, legibility and interaction), -1 pt per element missing or weak (-3 pts).

## Project Repository (15 pts)
✅ Good job!

## Video Demo (15 pts)
- Video does not show the primary challenge's display in the site and explain what was done and how it was built (-1 pts)

## Presentation (15 pts)
✅ Good job!

## Grade details

- Graded commit: 05ff088 (2026-11-22 21:16)
- Organization — Sections — FULL CREDIT (0 pts deducted): Abstract, Introduction, Related Work, Data, Design and Implementation, Results and Conclusion appear in the standard order, and the subsections are not over-split.
- Organization — Abstract length — FULL CREDIT (0 pts deducted): The abstract is about 150–155 words, inside the 150–250 range.
- Organization — Keywords — FULL CREDIT (0 pts deducted): A Keywords line follows the abstract.
- Organization — Roadmap — DEDUCTION (-1 pts): The introduction ends with a sentence about the dashboard and never tells the reader what Sections 2–6 cover.
- Organization — Prose — FULL CREDIT (0 pts deducted): Every section is written in paragraphs, with no bullet or numbered lists carrying content.
- Organization — Formatting — FULL CREDIT (0 pts deducted): The paper follows the single-column LNCS layout with numbered sections and the LNCS reference style.
- Organization — Outline — FULL CREDIT (0 pts deducted): The headings follow the standard outline, with Data added.
- Organization — Figures and tables — FULL CREDIT (0 pts deducted): The paper has two captioned figures and one captioned table.
- Organization — Placement — FULL CREDIT (0 pts deducted): Table 1 sits at the top of the page where the Data section begins, and Figs. 1 and 2 follow their first references at the top of page 4.
- Organization — Figure format — DEDUCTION (-0.5 pts): Fig. 2 has no color key for its yellow choropleth, and its station panel is cropped to three lines. Fig. 1 is a small crop of one corner of the city, so the map colors are hard to read at print size.
- Organization — Table format — FULL CREDIT (0 pts deducted): Table 1 has a numbered caption above it, no vertical rules, a clear header for each column, and a "Table 1" reference in the text.
- Purpose — Purpose — DEDUCTION (-1 pts): The introduction says renters lack home charging and that station maps hide shared ports. It never says who the dashboard is for (planners, residents) or what they should be able to decide with it.
- Purpose — Contributions — DEDUCTION (-2 pts): The introduction has no contributions statement. It only says the system "integrates 2SFCA with selectable routes," which describes features and does not name the visual-design contributions or the challenge each one answers.
- Purpose — Primary challenge statement — FULL CREDIT (0 pts deducted): The introduction sets "Our primary challenge is computational and visual" in its own sentence. It names the computed shared capacity across overlapping catchments, the encoding of need and supply across 2,663 block groups, and why station maps fall short.
- Purpose — Reachability challenge statement — FULL CREDIT (0 pts deducted): The introduction says travel times and route geometries are in no source dataset and must be derived on a road graph. It also says drawing all 20,455 candidate paths would obscure the choropleth, so one path is emphasized.
- Purpose — References — DEDUCTION (-1 pts): Related Work cites no visualization work on travel-time or accessibility choropleths with route or flow layers. Works for the primary challenge are limited to Trumbo's bivariate maps. Dijkstra, Delling and Wagner, and Luo et al. are methods cited in a clause, not compared with the project.
- Purpose — Limitations and future work — DEDUCTION (-1 pts): The conclusion lists limitations with some effects, such as free-flow times overstating catchments. Future work is one sentence naming traffic, live reliability, building-level origins, thresholds, and usability studies, with no plan for any of them.
- Methodology — Design process — DEDUCTION (-1 pts): The paper describes the final encodings (terciles, magenta priority class, casing) but never mentions alternatives, sketches, or iterations. It also gives no reasons for choosing the bivariate map or the route display over other options.
- Methodology — Implementation process — DEDUCTION (-1 pts): The pipeline (Python, OSMnx, NetworkX), React shared state, deck.gl, and MapLibre are described. The paper never says how Bootstrap supports the layout, and it does not describe Gen AI use. One or two sentences on Bootstrap and on Gen AI would close this.
- Methodology — Data — FULL CREDIT (0 pts deducted): Table 1 and the Data section give each source, its snapshot year, unit, and use, along with filtering, record counts, and processing. The estimated speeds (40 km/h fallback) are disclosed.
- Methodology — Dashboard integration — DEDUCTION (-1 pts): Section 4.2 says React shares selection state across the map, panels, legend, and chart. The paper has no overview figure of the whole dashboard, only two small crops, so the layout and view coordination are not shown.
- Methodology — Usage scenarios — FULL CREDIT (0 pts deducted): Section 5.1 walks a planner through a priority area, and Section 5.2 walks a resident through choosing a station. Each reports findings, such as the 2.8 to 1.25 advantage shrinkage and the 2,657 of 2,663 block groups within 15 minutes.
- Methodology — Primary challenge design — DEDUCTION (-2 pts): The bivariate display fits the challenge, and the 2SFCA pipeline and encodings are described and tied to Trumbo. The tercile breaks and the palette are not justified, and colorblind safety is not discussed. Fig. 1 is a small corner crop, so legibility at 2,663 block groups is not shown.
- Methodology — Primary challenge complexity — FULL CREDIT (0 pts deducted): The paper covers the 2,663 units, the computed shared supply, 27 zero-renter groups shown gray, simplified polygons, and static free-flow timing. It also covers the edge effect from omitting renters outside the City.
- Methodology — Primary challenge evidence — FULL CREDIT (0 pts deducted): Fig. 1 and the raw-versus-shared comparison (r = +0.47 against −0.07, quintile advantage 2.8 to 1.25) show the design changes what is seen. Usability studies are named as future work.
- Methodology — Reachability challenge design — DEDUCTION (-3 pts): The map routes from block groups to many stations and meets the fit and interaction elements. The paper does not say why block groups were chosen. The travel-time classes and the 15-minute driving threshold are listed without justification or a legend in Fig. 2. Roads are colored by road class, not by travel time on the choropleth's scale, and the road network is not justified.
- Methodology — Reachability challenge complexity — FULL CREDIT (0 pts deducted): The paper covers 20,455 candidate paths, 32 on-demand route shards, precomputed metrics, free-flow versus traffic, and reported ports versus live availability.
- Methodology — Reachability challenge evidence — FULL CREDIT (0 pts deducted): Section 5.2 and Fig. 2 walk through a route and a catchment (1,247 block groups). They report citywide results, such as 2,657 block groups reaching a station within 15 minutes, with the map integrated in the dashboard.
- Repository — Demo integration — FULL CREDIT (0 pts deducted): The site is one dashboard. The need-versus-supply choropleth, station layer, route layer, catchment, and drive-time scatter plot share one set of layer toggles and selection.
- Video — Title slide — FULL CREDIT (0 pts deducted): The video opens on a slide titled "ChargeReach LA: Mapping Access to Public Fast-Charging Infrastructure" with "Team 12".
- Video — Topic — FULL CREDIT (0 pts deducted): The narration explains that renters often cannot charge at home and rely on public DC fast charging. It names city and utility EV planners as the audience and "find tracts with high need but low supply" as their task.
- Video — Primary challenge — DEDUCTION (-1 pts): The video shows the need-versus-supply map and explains how to read the legend. It never says how the supply value is computed (shared capacity across overlapping catchments), which is not obvious from the display.
- Video — Reachability challenge — FULL CREDIT (0 pts deducted): The video shows the reachability tab. The narration explains snapping to the road network, free-flow travel times, nearest station, and the 5, 10, and 15-minute reach.
- Video — Integration — FULL CREDIT (0 pts deducted): The video moves from the need-versus-supply tab to the reachability tab within the same dashboard.
- Video — Other features — FULL CREDIT (0 pts deducted): The video shows and narrates clicking a block group to see its route, selecting a station to see its coverage area, and the scatter plot.

## Suggestions

- Organization — Sections: Introduction (Weak) — add a contributions statement, the intended users, and a roadmap paragraph. Related Work (Weak) — discuss each cited work in a sentence or two on what it does and what it lacks. Design & Implementation and Results (Adequate) — add design alternatives and a whole-dashboard overview figure. Conclusion (Adequate) — give a plan for each piece of future work.
- Organization — Roadmap: The end of the introduction should include a short paragraph saying what Sections 2 through 6 cover. This is all it takes.
- Organization — Figure format: Fig. 2 needs a color key (for example in the caption) for the choropleth and route colors, and its station panel should show enough to read. Fig. 1 should show a larger part of the city so the colors can be told apart at print size.
- Purpose — Purpose: The introduction does not say who the dashboard is for or what they decide with it. For example, say whether planners and residents each use it, and for what.
- Purpose — Contributions: The introduction lists no visualization contributions. Each should name the challenge it answers and what was built for it, for example the bivariate need and shared-supply map for the primary challenge and the selectable-route layer for the reachability challenge.
- Purpose — Primary challenge statement (Adequate: shared supply across overlapping catchments): The statement does not name each encoding or explain why a stock chart or station map cannot show them. For example, in the clinic accessibility map, the challenge is showing each area's travel time to its closest clinics. Those times are in no dataset, so they are computed by routing, and the routes share the areas' color scale, so the roads and areas must stay legible together.
- Purpose — Reachability challenge statement (Adequate: keeping route layer and choropleth legible): The statement says travel times are computed and routes would clutter the map. It does not say why no stock map draws these values or what has to be computed for each encoding. For example, in the clinic accessibility map, the challenge is showing each area's travel time to its closest clinics. Those times are in no dataset, so they are computed by routing, and the routes share the areas' color scale, so the roads and areas must stay legible together.
- Purpose — References (Weak; weakest group: reachability visualization): Add works on travel-time or accessibility maps with route or flow layers, such as isochrone and accessibility maps for clinics or other services, compared on how they compute and encode travel time. Add visualizations of bivariate need and supply data and of EV charging equity. Add research on EV charging demand and on travel time under traffic. Each should be discussed for what it lacks that this project adds.
- Purpose — Limitations and future work: Say how each future item would be done, for example how traffic slowdown would be modeled, what data would give live reliability, and how the usability study would run. Also say what the single origin per block group hides on the map.
- Methodology — Design process: Describe alternatives you considered, such as other bivariate palettes or showing all routes, and sketches or Figma iterations. Say why the chosen encodings suit the data and tasks.
- Methodology — Implementation process: One or two sentences on how Bootstrap supports the layout, and one on how Gen AI was used in design or coding, would complete this.
- Methodology — Dashboard integration: Add an overview figure of the whole dashboard and describe how the map, panels, legend, and chart respond to one another.
- Methodology — Primary challenge design (marks and color; legibility): Justify the tercile breaks and the palette, including colorblind safety. Show the map at a scale where 2,663 block groups are legible.
- Methodology — Reachability challenge design (units): Your paper does not justify the choice of block groups over other units. For example, tracts are the smallest units with reliable population counts for the area.
- Methodology — Reachability challenge design (choropleth encoding and calculation): The travel-time classes, threshold, and mode are listed without a reason, and Fig. 2 has no legend. In the clinic accessibility map, each area is colored by its travel time to its closest clinics on a sequential scale with justified breaks. Its start point, closest set, router and speeds, and areas beyond the threshold are all explained.
- Methodology — Reachability challenge design (road layer): Your road layer does not follow the clinic accessibility map. There, the roads from each area to its closest clinics are colored by travel time on the same scale as the areas, and stay visible where they cross an area of the same color. The paper also does not justify the choice of network. For example, drivers to a clinic use arterials and highways, while trails do not reach one.

> *Note: The competitive adjustment normalizes scores relative to the top performing projects in the cohort.*