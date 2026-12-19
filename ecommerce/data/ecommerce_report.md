# Ecommerce data check report

Built 2026-12-19. Result: **PASSED**

| Check | Result | Detail |
| --- | --- | --- |
| Formula tests | PASS | percentile and weighted-average hand checks reproduce exactly |
| Broadband matched (Census ACS B28002) | PASS | 100.0% of population (82.5% of ZIPs; PO-box and business ZIPs have no Census data) |
| Land area matched (Deluxe, square miles) | PASS | 100.0% of ZIPs |
| EASI metros matched to metro codes | PASS | 925 of 925 |
| EASI spending: Palm Springs | INFO | EASI includes Palm Springs in Los Angeles; the provisional Palm Springs DMA uses the Riverside–San Bernardino metro's per-household spending |
| EASI U.S. spending per household | INFO | Seven online categories $4,293.02: apparel $2,250.22; furniture $647.30; pets $745.21; sports $229.32; computers $177.59; beauty $234.61; audio $8.77 |
| EASI spending matched to DMAs | PASS | 210 of 210 |
| EASI spending matched to metros | PASS | 387 of 387 |
| EASI online-category total, DMAs vs. EASI's own total | PASS | 98.7% of EASI's $561.6B |
| DMA scores within 0–100 | PASS | 0 out of range; 1,470 scores computed, 0 not computed (missing input) |
| Metro scores within 0–100 | PASS | 0 out of range; 2,709 scores computed, 0 not computed (missing input) |
| Consumer Demand weights (out of about 20) | INFO | any: density 3, a2544_share 3, nokids_share 3, rent_share 2, inc150_share 2; apparel: density 3, a2544_share 3, nokids_share 3, rent_share 2, inc150_share 2, female_share 4, kids_share 3, a3554_share 1; home: density 3, a2544_share 3, nokids_share 3, rent_share 2, inc150_share 5, a1834_share 2, kids_share 2; pets: density 3, a2544_share 3, nokids_share 3, rent_share 2, inc150_share 2, a3554_share 3, kids_share 2, own_share 2, female_share 2; sports: density 3, a2544_share 3, nokids_share 3, rent_share 2, inc150_share 4, kids_share 2, male_share 1, a3554_share 1, own_share 1; electronics: density 3, a2544_share 4, nokids_share 3, rent_share 2, inc150_share 6, male_share 3; beauty: density 3, a2544_share 3, nokids_share 3, rent_share 2, inc150_share 3, female_share 3, a3554_share 2, kids_share 2 |
| Lines rank DMAs differently (rank correlation with any category) | INFO | apparel 0.98; home 0.99; pets 0.98; sports 0.98; electronics 0.99; beauty 0.98 |
| U.S. female share | PASS | 51.0% (expected 49%–53%) |
| U.S. own share | PASS | 65.2% (expected 58%–72%) |
| U.S. kids share | PASS | 29.5% (expected 22%–36%) |
| U.S. inc150 share | PASS | 23.0% (expected 12%–30%) |
| U.S. bband share | PASS | 91.0% (expected 80%–95%) |
| U.S. a2544 share | PASS | 34.4% (expected 30%–40%) |
| EASI online-category spending vs. $150K+ share across DMAs | INFO | correlation 0.80 |
| Counties built from ZIPs | PASS | 3,144 counties (2,400 with 10,000+ residents are ranked) |
| County scores within 0–100 | PASS | 0 out of range; 16,800 scores computed |
| States built from ZIPs | PASS | 51 of 51 (50 states and DC) |
| State scores within 0–100 | PASS | 0 out of range; 357 scores computed |
