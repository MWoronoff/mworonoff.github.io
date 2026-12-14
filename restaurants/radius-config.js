/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Restaurants",
  subtitle: "Pick a center ZIP or town and a radius, then choose the diners you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "restaurants-radius",
  profileNoun: "customer",   // headline: "Adults matching the <profile> customer profile"
  links: [ { label: "Restaurant Market Analyzer", url: "./" }, { label: "Home", url: "../analyzers/" } ],
  audienceData: "../shared/audience/zip_audience.json",
  extraData: [ { url: "../shared/audience/zip_audience_legal.json", label: "Home and home value data" } ],
  zipGeo: "../shared/geo/zip/{level}/{id}.json",
  customArea: true, countiesFirst: true, blendScore: true,   // Geography > Custom area: a list or file of ZIPs, counties, towns or locations
  ageSet: "adult",
  radii: [3, 5, 10, 15, 25, 50],
  radiusLabel: "Up to {r} miles",
  filters: ["gender", "age", "income5", "kids", "home"],
  profileLabel: "Target audience",
  profiles: [
    { id: "qsr", label: "Quick-service / fast food (QSR)", note: "Adults 18–54: households with children are only about a third of households, so the children filter is left off; add it for kid-focused promotions. Fast food customers over-index for children 2–17 at home (+18–35%) and at ages 35–54 (+12–14%), and lean urban (+9%); income is about average (AudienceSCAN 2026). Quick-service customers mostly come from within a few miles.", sel: { age: ["18_24", "25_34", "35_44", "45_54"] } },
    { id: "fastcasual", label: "Fast casual (upscale counter service)", note: "Adults 25–54 with household income of $100K or more: restaurant and takeout customers over-index at $150K+ (+38%), among homeowners (+11%) and parents of children 10–15 (+28–34%), and in the suburbs (AudienceSCAN 2026).", sel: { age: ["25_34", "35_44", "45_54"], income5: ["100_150", "150p"] } },
    { id: "pizza", label: "Pizza and delivery", note: "Adults 25–54 in households with children: pizza pick-up and delivery customers over-index for children at home (+40–47%), at ages 25–54 (+18–31%) and in cities (+20%) (AudienceSCAN 2026). Delivery zones usually run 3–5 miles.", sel: { age: ["25_34", "35_44", "45_54"], kids: true } },
    { id: "full", label: "Full-service (casual and family)", note: "Adults 25 and older with household income of $100K or more: restaurant and takeout customers over-index at $150K+ (+38%), among homeowners (+11%) and in the suburbs (AudienceSCAN 2026).", sel: { age: ["25_34", "35_44", "45_54", "55p"], income5: ["100_150", "150p"] } },
    { id: "catering", label: "Catering", note: "Adults 35 and older with household income of $75K or more: party hosts and attendees over-index at $150K+ (+39%) and $75K–$150K (+16%), among homeowners (+13%), parents of children 6–17 and in the suburbs (AudienceSCAN 2026).", sel: { age: ["35_44", "45_54", "55p"], income5: ["75_100", "100_150", "150p"] } }
  ],
  methodology: [
    { title: "Restaurant audiences", body: "Each preset starts from its line's 2026 AudienceSCAN customer profile (differences vs. all U.S. adults) and picks the matching Census ages, income and children at home. You can change any selection after picking a preset." },
    { title: "Home and home value", body: "Owner and renter shares come from Census by the age of the head of household, so they use each age group's own rate. Home value bands are the share of owner-occupied homes in each value range in the ZIP." }
  ]
};
