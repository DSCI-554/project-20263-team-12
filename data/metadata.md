# Data Metadata

## AFDC Alternative Fuel Stations

- Source organization: U.S. Department of Energy, Alternative Fuels Data Center
- Source page: https://afdc.energy.gov/data_download
- Dataset: Alternative Fuel Stations
- Timeframe: Current
- Website-generated snapshot date: November 5, 2026
- Downloaded: November 4, 2026, Pacific Time
- File format: CSV
- Geographic filter: California, United States
- Fuel type: Electric
- Station access: Public
- Station status: Open
- Original file: `afdc_ca_public_electric_2026-11-05.csv`
- Project use: Station locations, DC fast charging-port counts, station attributes, and reachability calculations

### Planned processing

1. Retain stations with `Fuel Type Code = ELEC`.
2. Retain records with `Access Code = public`.
3. Retain records with `Status Code = E`.
4. Retain records where `EV DC Fast Count > 0`.
5. Remove records with missing or invalid coordinates.
6. Retain stations within the City of Los Angeles analysis area and its boundary buffer.
7. Export the cleaned station data as GeoJSON.

### Relevant fields

- `ID`
- `Station Name`
- `Latitude`
- `Longitude`
- `EV DC Fast Count`
- `EV Connector Types`
- `EV Network`
- `Access Days Time`
- `Date Last Confirmed`
- `Updated At`
- `Open Date`

## California Energy Commission EV Chargers

- Source organization: California Energy Commission
- Source page: https://www.energy.ca.gov/zevstats
- Download page: https://www.energy.ca.gov/files/zev-and-infrastructure-stats-data
- Dataset: Electric Vehicle Chargers in California
- File updated: October 15, 2026
- Data as of: June 30, 2026
- Downloaded: November 4, 2026, Pacific Time
- File format: XLSX
- Geographic coverage: California, summarized by county
- Original file: `cec_ev_chargers_2026-10-15.xlsx`
- Project use: Contextual statistics, historical comparison, and validation only

### Important limitation

The CEC workbook contains county-level charging-port counts rather than station-level coordinates. It is not used for road routing or station catchment calculations. CEC and AFDC records are not added together because their sources, coverage, and update schedules differ.

## Date convention

Download dates use Pacific Time. Source-provided snapshot and update dates are preserved exactly as published.

## Data separation

- AFDC is the primary source for station-level mapping and reachability.
- CEC is a secondary source for contextual and county-level statistics.
- Raw source files are preserved without modification.
- Cleaned and derived files are stored under `data/processed/`.