# State-only measures (Dec 2026)

Free, official state-level data shown on the State level of the analyzers as context. Not used in any score.
Fetched Dec 19, 2026 through a browser (the build machine cannot reach these sites); `build_state_extra.py` reads these files.

| File | Source | Period | Notes |
|---|---|---|---|
| bea_pce_2025_per_person.csv | BEA Personal Consumption Expenditures by State, SAPCE.zip (tables SAPCE2/3/4) | 2025 | Dollars per person: category $ / BEA population (PCE total / per-capita PCE). Lines: vehicles = SAPCE4 54 Motor vehicles; furn = SAPCE4 31 Furniture, furnishings, floor coverings; meals = SAPCE4 102 Purchased meals and beverages; lodging = SAPCE4 104 Accommodations; health = SAPCE4 37 Health; finance = SAPCE4 105 Financial services and insurance; legal = SAPCE4 122 Legal services; higher_ed = SAPCE4 97 Higher education; household_maint = SAPCE3 107 Household maintenance; rent = SAPCE4 20 Rental of tenant-occupied housing; goods = SAPCE3 2 Goods; pce = total |
| bea_personal_income_2025.csv | BEA SAINC1 (SAINC.zip), line 1 Personal income | 2024 to 2025 | Annual, not seasonally adjusted, current dollars (millions) |
| bfs_state_12mo.csv | Census Business Formation Statistics, bfs_monthly.csv | Dec 2025 to Nov 2026 | Not seasonally adjusted. High-propensity applications = those likely to become businesses with payroll |
| irs_migration_2324.csv | IRS SOI state-to-state migration (stateinflow2324 / stateoutflow2324), "Total Migration-US" rows | Tax years 2023 to 2024 | people = individuals (n2); agi in $ thousands |
| afdc_registrations_2025.csv | Dept. of Energy, Alternative Fuels Data Center, light-duty vehicle registrations by state | 2025 | EV = battery electric |
| franchise_state_rules.csv | State franchise laws (13 registration states; filing states require a business-opportunity or FDD filing) | 2026 | |
