# Healthcare data check report

Built 2026-12-19. Result: **PASSED**

| Check | Result | Detail |
| --- | --- | --- |
| Formula tests | PASS | percentile and weighted-average hand checks reproduce exactly |
| Land area source | INFO | Census 2026 Gazetteer ZCTA file (33,791 ZIPs) |
| Business Patterns years | INFO | 2023 (growth measured from 2022) |
| Business ZIPs matched to the ZIP geography | PASS | 823 of 564,557 healthcare businesses sit in ZIPs not in the geography table |
| ZIP detail coverage of county counts (cells under 3 businesses aren't published) | INFO | Primary care 96%; Hospitals and health systems 11%; Urgent and emergency care 52%; Pharmacy 75%; Dental 95%; Hearing and audiology 78%; Eye care 65%; Chiropractic and physical therapy 83%; Behavioral and mental health 80%; Med spa and aesthetics 96%; Assisted living and home care 77% |
| Published benchmark: dentist offices | PASS | 135,665 (expected 110,000–150,000) |
| Published benchmark: pharmacies | PASS | 41,790 (expected 35,000–50,000) |
| County businesses outside the ZIP geography | INFO | 632 of 659,222 (mostly Census 'statewide' records with no county); counted in U.S. totals only |
| CDC PLACES release | INFO | 2025; measures found: fairpoor, diabetes, bphigh, nodental, hearing, vision, arthritis, obesity, depression, mhlth, indeplive |
| CDC PLACES ZCTA gaps filled with county values | INFO | Fair or poor health 10,763 ZIPs; Diabetes 10,763 ZIPs; High blood pressure 10,763 ZIPs; No dental visit in past year 8,226 ZIPs; Hearing disability 10,763 ZIPs; Vision disability 10,763 ZIPs; Arthritis 10,763 ZIPs; Obesity 10,763 ZIPs; Depression 10,763 ZIPs; Frequent mental distress 10,763 ZIPs; Independent-living disability 10,763 ZIPs |
| Adults covered by CDC PLACES | PASS | 94.7% |
| Filling CDC 2025 gaps: Fair or poor health | PASS | used; tested average county error (pts): prev region 0.99; prev local 1.05; neighbors 3.15; model 1.38. Best: prev region (Ohio 1.69, West Virginia 1.08, New York 0.60, Maryland 1.33, Tennessee 0.68, Indiana 0.56); 3,104 ZIPs |
| Filling CDC 2025 gaps: Diabetes | PASS | used; tested average county error (pts): prev region 0.42; prev local 0.58; neighbors 1.95; model 1.02. Best: prev region (Ohio 0.40, West Virginia 0.35, New York 0.38, Maryland 0.29, Tennessee 0.53, Indiana 0.57); 3,104 ZIPs |
| Filling CDC 2025 gaps: High blood pressure | PASS | used; tested average county error (pts): prev region 1.12; prev local 1.35; neighbors 4.23; model 3.30. Best: prev region (Ohio 1.10, West Virginia 1.14, New York 0.94, Maryland 1.05, Tennessee 0.76, Indiana 1.70); 3,104 ZIPs |
| Filling CDC 2025 gaps: No dental visit in past year | PASS | used; tested average county error (pts): prev region 0.00; prev local 0.00; neighbors 5.59; model 2.24. Best: prev region (Ohio 0.00, West Virginia 0.00, New York 0.00, Maryland 0.00, Tennessee 0.00, Indiana 0.00); 1 ZIPs |
| Filling CDC 2025 gaps: Hearing disability | PASS | used; tested average county error (pts): prev region 0.33; prev local 0.25; neighbors 1.07; model 0.69. Best: prev local (Ohio 0.21, West Virginia 0.32, New York 0.24, Maryland 0.16, Tennessee 0.36, Indiana 0.21); 3,104 ZIPs |
| Filling CDC 2025 gaps: Vision disability | PASS | used; tested average county error (pts): prev region 0.18; prev local 0.26; neighbors 0.81; model 0.80. Best: prev region (Ohio 0.28, West Virginia 0.16, New York 0.12, Maryland 0.09, Tennessee 0.11, Indiana 0.31); 3,104 ZIPs |
| Filling CDC 2025 gaps: Arthritis | PASS | used; tested average county error (pts): prev region 0.80; prev local 1.14; neighbors 4.28; model 3.99. Best: prev region (Ohio 0.57, West Virginia 0.97, New York 0.67, Maryland 0.67, Tennessee 1.10, Indiana 0.81); 3,104 ZIPs |
| Filling CDC 2025 gaps: Obesity | PASS | used, lower confidence (error 1.5–3 pts); tested average county error (pts): prev region 2.32; prev local 2.67; neighbors 4.15; model 3.68. Best: prev region (Ohio 2.45, West Virginia 2.34, New York 1.81, Maryland 2.83, Tennessee 2.37, Indiana 2.13); 3,104 ZIPs |
| Filling CDC 2025 gaps: Depression | PASS | used, lower confidence (error 1.5–3 pts); tested average county error (pts): prev region 1.56; prev local 1.53; neighbors 3.01; model 4.65. Best: prev local (Ohio 1.67, West Virginia 3.19, New York 0.78, Maryland 0.90, Tennessee 1.27, Indiana 1.36); 3,104 ZIPs |
| Filling CDC 2025 gaps: Frequent mental distress | PASS | used; tested average county error (pts): prev region 0.63; prev local 0.96; neighbors 1.72; model 1.50. Best: prev region (Ohio 0.80, West Virginia 1.10, New York 0.33, Maryland 0.46, Tennessee 0.36, Indiana 0.73); 3,104 ZIPs |
| Filling CDC 2025 gaps: Independent-living disability | PASS | used; tested average county error (pts): prev region 0.46; prev local 0.59; neighbors 1.24; model 0.54. Best: prev region (Ohio 1.06, West Virginia 0.32, New York 0.13, Maryland 0.23, Tennessee 0.59, Indiana 0.46); 3,104 ZIPs |
| Adults covered by CDC PLACES plus estimates | INFO | 100.0% |
| CDC BRFSS download | INFO | 105,686 rows by age; 54 locations; national median rows: no |
| CDC BRFSS rates by age: Diabetes | WARN | not found; radius tool uses the all-adult rate at every age. Nearby: Days when mental health status not good (variable calculated from one or more BRFSS questions) = 1-13 days when mental health not good | Days when mental health status not good (variable calculated from one or more BRFSS questions) = 14+ days when mental health not good | Days when mental health status not good (variable calculated from one or more BRFSS questions) = Zero days when mental health not good | Have you ever been told by a doctor that you have diabetes? = No | Have you ever been told by a doctor that you have diabetes? = No, pre-diabetes or borderline diabetes | Have you ever been told by a doctor that you have diabetes? = Yes |
| CDC BRFSS rates by age (all-states median) | INFO | High blood pressure (2025, “Adults who have been told they have high blood pressure (var”): 18–34 12.3%, 35–64 34.6%, 65–74 59.8%, 75+ 59.8%; Arthritis (2025, “Adults who have been told they have arthritis (variable calc”): 18–34 6.0%, 35–64 26.1%, 65–74 52.2%, 75+ 52.2%; Obesity (2025, “Weight classification by Body Mass Index (BMI) (variable cal”): 18–34 28.2%, 35–64 39.1%, 65–74 30.9%, 75+ 30.9%; Depression (2025, “Ever told you that you have a form of depression?”): 18–34 27.3%, 35–64 23.0%, 65–74 15.2%, 75+ 15.2%; Frequent mental distress (2025, “Days when mental health status not good (variable calculated”): 18–34 20.6%, 35–64 16.3%, 65–74 9.3%, 75+ 9.3%; Fair or poor health (2025, “How is your general health?”): 18–34 12.8%, 35–64 18.8%, 65–74 22.7%, 75+ 22.7% |
| CDC BRFSS rates by age: plausible | PASS | diabetes, high blood pressure and arthritis at least twice as common at 65+ as at 18–34 |
| EASI healthcare spending: Palm Springs | INFO | EASI includes Palm Springs in Los Angeles; the provisional Palm Springs DMA uses the Riverside–San Bernardino metro's per-household spending |
| EASI U.S. healthcare spending per household | INFO | Medical services $1,215.73; Prescription drugs $215.68; Physician's services $237.83; Hospital room and services $156.94; Dental services $370.92; Eye care (eyecare services, eyeglasses and contact lenses) $154.04; Hearing aids $12.19; Personal care services $483.73 |
| EASI healthcare spending matched to DMAs | PASS | 210 of 210 |
| EASI healthcare spending matched to metros | PASS | 387 of 387 |
| Score reality check: categories not checked | INFO | Urgent and emergency care; Hearing and audiology; Med spa and aesthetics (no Census industry matches these categories, so business employment isn't a meaningful benchmark) |
| Score reality check, DMAs: rank correlation with category businesses' employees per 1,000 households, score (without Competition) | INFO | Primary care 0.03 (0.23); Hospitals and health systems -0.03 (-0.09); Pharmacy -0.14 (0.35); Dental 0.09 (0.46); Eye care -0.06 (0.26); Chiropractic and physical therapy -0.05 (0.31); Behavioral and mental health 0.07 (0.40); Assisted living and home care 0.20 (0.43). Weak (under 0.20 without Competition): Hospitals and health systems |
| Score reality check, metros: rank correlation with category businesses' employees per 1,000 households, score (without Competition) | INFO | Primary care -0.09 (0.07); Hospitals and health systems -0.28 (-0.22); Pharmacy -0.27 (0.21); Dental -0.08 (0.28); Eye care -0.19 (0.08); Chiropractic and physical therapy -0.10 (0.24); Behavioral and mental health -0.04 (0.27); Assisted living and home care 0.05 (0.29). Weak (under 0.20 without Competition): Primary care, Hospitals and health systems Reviewed and kept (benchmark doesn't fit): Eye care (need (age 45+, diabetes, vision difficulty) runs highest where providers are scarcer; the DMA check passes). |
| EASI medical services total, DMAs vs. EASI's own total | PASS | 98.7% of EASI's $159.0B |
| EASI prescription drugs total, DMAs vs. EASI's own total | PASS | 98.7% of EASI's $28.2B |
| EASI physician's services total, DMAs vs. EASI's own total | PASS | 98.7% of EASI's $31.1B |
| EASI hospital room and services total, DMAs vs. EASI's own total | PASS | 98.7% of EASI's $20.5B |
| EASI dental services total, DMAs vs. EASI's own total | PASS | 98.7% of EASI's $48.5B |
| EASI eye care (eyecare services, eyeglasses and contact lenses) total, DMAs vs. EASI's own total | PASS | 98.7% of EASI's $20.2B |
| EASI hearing aids total, DMAs vs. EASI's own total | PASS | 98.7% of EASI's $1.6B |
| EASI personal care services total, DMAs vs. EASI's own total | PASS | 98.7% of EASI's $63.3B |
| Cross-check vs. EASI: Hearing disability | INFO | correlation with EASI hearing trouble: 0.49 across 22 metros with estimated values; 0.71 across 365 metros with CDC values |
| Cross-check vs. EASI: Vision disability | INFO | correlation with EASI vision trouble: 0.37 across 22 metros with estimated values; 0.52 across 365 metros with CDC values |
| EASI layer matched to metros | PASS | 387 of 387 metros |
| DMA scores within 0–100 | PASS | 0 out of range; 2,310 scores computed, 0 not computed (missing input) |
| DMA business counts never negative | PASS | 0 |
| Metro scores within 0–100 | PASS | 0 out of range; 4,257 scores computed, 0 not computed (missing input) |
| Metro business counts never negative | PASS | 0 |
| DMA roll-up matches county totals: Primary care | PASS | DMAs 204,293 vs counties 204,303 |
| DMA roll-up matches county totals: Hospitals and health systems | PASS | DMAs 5,762 vs counties 5,763 |
| DMA roll-up matches county totals: Urgent and emergency care | PASS | DMAs 10,034 vs counties 10,035 |
| DMA roll-up matches county totals: Pharmacy | PASS | DMAs 41,774 vs counties 41,780 |
| DMA roll-up matches county totals: Dental | PASS | DMAs 135,635 vs counties 135,643 |
| DMA roll-up matches county totals: Hearing and audiology | PASS | DMAs 62,064 vs counties 62,069 |
| DMA roll-up matches county totals: Eye care | PASS | DMAs 34,208 vs counties 34,210 |
| DMA roll-up matches county totals: Chiropractic and physical therapy | PASS | DMAs 91,788 vs counties 91,794 |
| DMA roll-up matches county totals: Behavioral and mental health | PASS | DMAs 63,308 vs counties 63,316 |
| DMA roll-up matches county totals: Med spa and aesthetics | PASS | DMAs 204,293 vs counties 204,303 |
| DMA roll-up matches county totals: Assisted living and home care | PASS | DMAs 61,448 vs counties 61,451 |
| U.S. population (Deluxe) | INFO | 334,913,506 |
| Counties built from ZIPs | PASS | 3,144 counties (2,400 with 10,000+ residents are ranked) |
| County scores within 0–100 | PASS | 0 out of range; 26,400 scores computed |
| States built from ZIPs | PASS | 51 of 51 (50 states and DC) |
| State scores within 0–100 | PASS | 0 out of range; 561 scores computed |
