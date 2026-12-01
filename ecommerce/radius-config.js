/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Ecommerce",
  subtitle: "Pick a center ZIP or town and a radius, or a custom list of ZIPs, then choose the online shoppers you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "ecommerce-radius",
  links: [ { label: "Ecommerce Market Analyzer", url: "./" }, { label: "Home", url: "../analyzers/" } ],
  audienceData: "../shared/audience/zip_audience.json",
  extraData: [ { url: "../shared/audience/zip_audience_legal.json", label: "Home and home value data" } ],
  zipGeo: "../shared/geo/zip/{level}/{id}.json",
  customArea: true, countiesFirst: true, blendScore: true,   // Geography > Custom area: a list or file of ZIPs, counties, towns or locations
  ageSet: "adult",
  radii: [5, 10, 15, 25, 50, 100],
  radiusLabel: "Up to {r} miles",
  filters: ["gender", "age", "income5", "kids", "home"],
  profileLabel: "Target audience",
  profiles: [
    { id: "any", label: "Online-first shoppers", note: "Adults 25–44: online-first shoppers over-index at ages 25–44 (+15%), among households with no children and none planned (+16%), in cities (+18%), among renters (+12%) and at $150K+ income (+12%); gender is about even (AudienceSCAN 2026). An online seller isn't tied to a store, so a large radius or a custom list of top ZIPs usually fits best.", sel: { age: ["25_34", "35_44"] } },
    { id: "any-affluent", label: "Online-first shoppers, $100K+", note: "Adults 25–44 with household income of $100K or more: the higher-spending part of the online-first audience (+12% at $150K+, AudienceSCAN 2026).", sel: { age: ["25_34", "35_44"], income5: ["100_150", "150p"] } }
  ],
  methodology: [
    { title: "Online shopper audiences", body: "Each preset starts from the 2026 AudienceSCAN Online First Shoppers profile (differences vs. all U.S. adults) and picks the matching Census ages and income. You can change any selection after picking a preset." },
    { title: "Home and home value", body: "Owner and renter shares come from Census by the age of the head of household, so they use each age group's own rate. Home value bands are the share of owner-occupied homes in each value range in the ZIP." }
  ]
};
