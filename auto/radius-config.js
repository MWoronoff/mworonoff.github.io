/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Auto",
  subtitle: "Pick a center ZIP or town and a radius, then choose the vehicle buyers you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "auto-radius",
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
