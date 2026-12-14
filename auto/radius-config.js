/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Auto",
  subtitle: "Pick a center ZIP or town and a radius, then choose the vehicle buyers you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "auto-radius",
  profileNoun: "buyer",   // headline: "Adults matching the <profile> buyer profile"
  // Likely buyers in the next 12 months, in households (one retail sale = one buying household).
  // us: 2025 U.S. retail sales for the vehicle type. New: J.D. Power-GlobalData retail 13,599,300, split car 17% / truck-SUV 83%
  // (NADA/Omdia: cars 2.75M of 16.22M). Used: Cox Automotive retail ~20.4M, split car 36.6% / truck-SUV 63.4% (Experian used
  // retail registrations). Hybrid ~14% and EV 7.8% of new retail (EIA/Omdia; Kelley Blue Book).
  buyers: {
    newcar: { us: 2305677, what: "a new car", newState: true },
    newtruck: { us: 11293623, what: "a new truck or SUV", newState: true },
    usedcar: { us: 7482175, what: "a used car" },
    usedtruck: { us: 12960927, what: "a used truck or SUV" },
    hybrid: { us: 1903902, what: "a new hybrid", newState: true },
    ev: { us: 1060745, what: "a new electric vehicle", newState: true, ev: true }
  },
  buyersNote: "Estimated from 2025 U.S. retail sales (J.D. Power-GlobalData, Cox Automotive, Experian, Kelley Blue Book), shared out by where the profile lives and adjusted by state (NADA/S&P Global Mobility new-vehicle retail registrations; Alliance for Automotive Innovation EV share). Counts households; hybrid and EV buyers are part of the new-vehicle totals.",
  buyersMethod: "Shown for each vehicle profile. Start from 2025 U.S. retail sales of that type of vehicle (J.D. Power-GlobalData new retail sales, 13.6 million, split cars 17% and trucks and SUVs 83% per NADA; Cox Automotive used retail sales, about 20.4 million, split by Experian body-style shares; hybrids about 14% and EVs 7.8% of new sales). Share those sales out to each ZIP in proportion to the profile audience, then adjust by state: new-vehicle retail registrations per household (NADA Data 2025, S&P Global Mobility) and, for EVs, each state's EV share of new registrations (Alliance for Automotive Innovation). Across every ZIP the figures add back up to U.S. sales. Counted in households (one sale = one buying household); hybrid and EV buyers are part of the new-vehicle totals. Used buyers use the national rate.",
  // New-vehicle retail registrations per household, by state (1 = U.S. average): 2025 state share of new-vehicle retail
  // registrations (NADA Data 2025, from S&P Global Mobility; shown to one decimal) / state share of U.S. households (ACS). DC: 1.
  buyersState: { AK: 0.96, AL: 0.91, AR: 0.96, AZ: 0.95, CA: 1.13, CO: 0.93, CT: 0.99, DE: 0.96, FL: 1.39, GA: 0.95, HI: 1.05, IA: 0.79, ID: 0.91, IL: 0.87, IN: 0.76, KS: 0.66, KY: 0.71, LA: 0.93, MA: 1.02, MD: 0.93, ME: 1.08, MI: 1.11, MN: 0.78, MO: 0.77, MS: 0.79, MT: 1.13, NC: 0.91, ND: 1.17, NE: 0.81, NH: 1.39, NJ: 1.22, NM: 0.93, NV: 0.97, NY: 0.97, OH: 0.96, OK: 0.83, OR: 0.75, PA: 0.91, RI: 0.88, SC: 0.98, SD: 1.06, TN: 0.82, TX: 1.26, UT: 0.92, VA: 0.88, VT: 1.42, WA: 0.76, WI: 0.83, WV: 1.06, WY: 1.06 },
  // EV share of new light-duty registrations by state, full-year 2025 (Alliance for Automotive Innovation, Get Connected Q4 2025)
  buyersEV: { AK: 3.13, AL: 3.62, AR: 2.57, AZ: 8.77, CA: 23.86, CO: 19.85, CT: 10.42, DC: 18.98, DE: 9.26, FL: 9.93, GA: 8.70, HI: 10.80, IA: 3.76, ID: 4.81, IL: 8.14, IN: 5.29, KS: 4.56, KY: 3.79, LA: 3.49, MA: 10.56, MD: 9.75, ME: 4.66, MI: 8.61, MN: 6.58, MO: 3.81, MS: 2.24, MT: 3.77, NC: 7.63, ND: 1.82, NE: 4.24, NH: 5.57, NJ: 12.23, NM: 4.99, NV: 16.20, NY: 9.11, OH: 5.24, OK: 1.23, OR: 15.51, PA: 6.32, RI: 6.77, SC: 4.45, SD: 3.35, TN: 5.26, TX: 7.10, UT: 8.78, VA: 8.37, VT: 9.19, WA: 18.98, WI: 4.45, WV: 2.01, WY: 2.26, US: 9.59 },
  links: [ { label: "Auto Market Analyzer", url: "./" }, { label: "Home", url: "../analyzers/" } ],
  audienceData: "../shared/audience/zip_audience.json",
  extraData: [
    { url: "../shared/audience/zip_audience_legal.json", label: "Home and employment data" },
    { url: "../shared/audience/zip_audience_auto.json", label: "Vehicle data", source: "Census ACS vehicles available (B25044)" }
  ],
  zipGeo: "../shared/geo/zip/{level}/{id}.json",
  customArea: true, countiesFirst: true, blendScore: true,   // Geography > Custom area: a list or file of ZIPs, counties, towns or locations
  ageSet: "adult",
  radii: [5, 10, 15, 25, 50, 100],
  radiusLabel: "Up to {r} miles",
  filters: ["gender", "age", "income", "vehicles", "car", "kids", "home"],
  profileLabel: "Target audience",
  profiles: [
    { id: "newcar", filters: ["gender", "age", "income", "kids", "home"], label: "New cars", note: "Adults 35 and older with household income of $50K or more: adults 55+ account for nearly half of new-vehicle registrations and 18–34 for under 10% (S&P Global Mobility, 2025). New car buyers also over-index among parents, evenly across incomes from $35K up (Scarborough).", sel: { age: ["35_44", "45_54", "55p"], income: ["50_75", "75_100", "100_150", "150_200", "200p"] } },
    { id: "newtruck", filters: ["gender", "age", "income", "vehicles", "kids", "home"], label: "New trucks and SUVs", note: "Adults 45 and older with household income of $100K or more in households with 2 or more vehicles: new pickup, SUV and van buyers over-index at ages 45–64 (index 120–130) and $100K+ (127–158; Scarborough).", sel: { age: ["45_54", "55p"], income: ["100_150", "150_200", "200p"], vehicles: ["2", "3p"] } },
    { id: "usedcar", filters: ["gender", "age", "income", "vehicles", "car"], label: "Used cars", note: "Adults 18–54 with household income under $75K, widened so the preset covers most buyers, not only the highest-index groups: used car buyers over-index at ages 18–44 (index 116–187) and under $50K (130–146; Scarborough).", sel: { age: ["18_24", "25_34", "35_44", "45_54"], income: ["lt35", "35_50", "50_75"] } },
    { id: "usedtruck", filters: ["gender", "age", "income", "vehicles", "car"], label: "Used trucks and SUVs", note: "Adults 25–54 with household income under $75K in households with 2 or more vehicles: used pickup, SUV and van buyers over-index at ages 25–54 (index 110–131), under $75K and among parents (151; Scarborough).", sel: { age: ["25_34", "35_44", "45_54"], income: ["lt35", "35_50", "50_75"], vehicles: ["2", "3p"] } },
    { id: "hybrid", filters: ["gender", "age", "income", "kids", "home"], label: "Hybrid vehicles", note: "Homeowners 35 and older with household income of $75K or more: households planning to buy a new hybrid over-index at 45+ (65+ index 115; 18–24 only 68), $100K+ (133–154), homeowners (115) and college graduates (postgraduate 168; Scarborough). That covers about three-quarters of hybrid planners by age and two-thirds by income.", sel: { age: ["35_44", "45_54", "55p"], income: ["75_100", "100_150", "150_200", "200p"], home: ["ownlt200", "own200_400", "own400_750", "own750p"] } },
    { id: "ev", filters: ["gender", "age", "income", "kids", "home"], label: "Electric vehicles", note: "Homeowners 25–54 with household income of $100K or more: households planning to buy a new electric vehicle over-index at 35–54 (index 136–141; 65+ only 51), $250K+ (225), homeowners (113) and college graduates (postgraduate 176; Scarborough). EV shoppers also live in cities (62%; rural only 6%) and own their homes, where they can charge (AudienceSCAN 2026).", sel: { age: ["25_34", "35_44", "45_54"], income: ["100_150", "150_200", "200p"], home: ["ownlt200", "own200_400", "own400_750", "own750p"] } }
  ],
  methodology: [
    { title: "Vehicles in household", body: "The share of households in the ZIP with no vehicle, 1, 2, or 3 or more vehicles available (Census), applied to the adults selected." },
    { title: "Combining traits", body: "Traits are combined as if they were independent within a ZIP. Traits that go together (higher income and more vehicles, for example) are more common together than that, so a selection that combines them is a conservative estimate." }
  ]
};
