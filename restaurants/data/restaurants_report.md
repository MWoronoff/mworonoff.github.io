# Restaurants data check report

Built 2026-12-19. Result: **PASSED**

| Check | Result | Detail |
| --- | --- | --- |
| Formula tests | PASS | percentile and weighted-average hand checks reproduce exactly |
| Land area matched (Deluxe, square miles) | PASS | 100.0% of ZIPs |
| Restaurants counted (Census ZIP Code Business Patterns 2023) | PASS | full-service 722511: 248,564; limited-service 722513: 262,715; snack and coffee 722515: 76,862; caterers 722320: 6,297 |
| ZIP cells withheld | INFO | Census doesn't publish ZIP cells with fewer than 3 businesses, so area counts slightly undercount |
| EASI metros matched to metro codes | PASS | 925 of 925 |
| EASI spending: Palm Springs | INFO | EASI includes Palm Springs in Los Angeles; the provisional Palm Springs DMA uses the Riverside–San Bernardino metro's per-household spending |
| EASI U.S. spending per household | INFO | Quick-service / fast food (QSR) $1,873.66; Fast casual (upscale counter service) $1,873.66; Pizza and delivery $1,873.66; Full-service (casual and family) $1,542.95; Catering $35.03; eating out is 39.6% of all food spending |
| EASI spending matched to DMAs | PASS | 210 of 210 |
| EASI spending matched to metros | PASS | 387 of 387 |
| EASI full-service total, DMAs vs. EASI's own total | PASS | 98.7% of EASI's $201.8B |
| DMA scores within 0–100 | PASS | 0 out of range; 1,050 scores computed, 0 not computed (missing input) |
| Metro scores within 0–100 | PASS | 0 out of range; 1,935 scores computed, 0 not computed (missing input) |
| DMA roll-up matches ZIP totals: restaurants and caterers | PASS | DMAs 594,248 vs ZIPs 594,248 |
| U.S. homeowner share | PASS | 65.2% (expected 58%–72%) |
| U.S. share of households with children | PASS | 29.5% (expected 22%–36%) |
| U.S. share of households earning $75k+ | PASS | 53.1% (expected 35%–60%) |
| U.S. share of households earning $150k+ | PASS | 23.0% (expected 12%–30%) |
| Lines rank DMAs differently (rank correlation between lines) | INFO | qsr/full 0.88; qsr/pizza 0.98; fastcasual/full 0.88; full/catering 0.76 |
| Counties built from ZIPs | PASS | 3,144 counties (2,400 with 10,000+ residents are ranked) |
| County scores within 0–100 | PASS | 0 out of range; 12,000 scores computed |
| States built from ZIPs | PASS | 51 of 51 (50 states and DC) |
| State scores within 0–100 | PASS | 0 out of range; 255 scores computed |
