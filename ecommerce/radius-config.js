/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Ecommerce",
  subtitle: "Pick a center ZIP or town and a radius, or a custom list of ZIPs, then choose the online shoppers you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "ecommerce-radius",
  profileNoun: "shopper",   // headline: "Adults matching the <profile> shopper profile"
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
    { id: "any", label: "Online-first shoppers", note: "Adults 25–54: online-first shoppers over-index at ages 25–44 (+15%), a mild lean, so 45–54 is included, among households with no children and none planned (+16%), in cities (+18%), among renters (+12%) and at $150K+ income (+12%); gender is about even (AudienceSCAN 2026). An online seller isn't tied to a store, so a large radius or a custom list of top ZIPs usually fits best.", sel: { age: ["25_34", "35_44", "45_54"] } },
    { id: "apparel", label: "Apparel and shoes", note: "Women 25–54: women's shoe buyers are 52% more likely to be women and over-index among parents (123) and ages 35–54 (Scarborough 2026), blended with the online-first profile (ages 25–44, AudienceSCAN 2026).", sel: { gender: ["f"], age: ["25_34", "35_44", "45_54"] } },
    { id: "home", label: "Home and furniture", note: "Adults 25–54 with household income of $100K or more, matching the Furniture analyzer: furniture buyers over-index at $100K+ (118–139) and ages 18–34 (112–116) (Scarborough 2026).", sel: { age: ["25_34", "35_44", "45_54"], income5: ["100_150", "150p"] } },
    { id: "pets", label: "Pet supplies", note: "Adults 35 and older: pet supply shoppers over-index at ages 35–64, among parents (111) and homeowners (106) (Scarborough 2026); online-first shoppers skew 25–44.", sel: { age: ["35_44", "45_54", "55p"] } },
    { id: "sports", label: "Sporting goods", note: "Adults 25–54 in households with children: sports equipment buyers over-index among parents (157), at $250K+ income (182), among men (130) and at ages 35–44 (138) (Scarborough 2026).", sel: { age: ["25_34", "35_44", "45_54"], kids: true } },
    { id: "electronics", label: "Electronics and computers", note: "Adults 25–54 with household income of $100K or more: consumer electronics buyers over-index at $250K+ (142) and among men (119), a mild lean that still leaves women about 40% of buyers, so gender is left open (Scarborough 2026).", sel: { age: ["25_34", "35_44", "45_54"], income5: ["100_150", "150p"] } },
    { id: "beauty", label: "Beauty and personal care", note: "Women 25–54: people who bought skincare online in the past 6 months are 36% more likely to be women, peak at ages 35–54 (115–121) and over-index among parents (118) and $100K+ households (114–119) (Scarborough 2026).", sel: { gender: ["f"], age: ["25_34", "35_44", "45_54"] } },
    { id: "any-affluent", label: "Online-first shoppers, $100K+", note: "Adults 25–44 with household income of $100K or more: the higher-spending part of the online-first audience (+12% at $150K+, AudienceSCAN 2026).", sel: { age: ["25_34", "35_44"], income5: ["100_150", "150p"] } }
  ],
  methodology: [
    { title: "Online shopper audiences", body: "Each preset starts from the 2026 AudienceSCAN Online First Shoppers profile (differences vs. all U.S. adults) and picks the matching Census ages and income. You can change any selection after picking a preset." },
    { title: "Home and home value", body: "Owner and renter shares come from Census by the age of the head of household, so they use each age group's own rate. Home value bands are the share of owner-occupied homes in each value range in the ZIP." }
  ]
};
