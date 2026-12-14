/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Legal",
  subtitle: "Pick a center ZIP or town and a radius, then choose the clients you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "legal-radius",
  profileNoun: "client",   // headline: "Adults matching the <profile> client profile"
  links: [ { label: "Legal Market Analyzer", url: "./" }, { label: "Home", url: "../analyzers/" } ],
  audienceData: "../shared/audience/zip_audience.json",
  extraData: [ { url: "../shared/audience/zip_audience_legal.json", label: "Home, home value and employment data" } ],
  zipGeo: "../shared/geo/zip/{level}/{id}.json",
  customArea: true, countiesFirst: true, blendScore: true,   // Geography > Custom area: a list or file of ZIPs, counties, towns or locations
  ageSet: "adult",
  radii: [5, 10, 15, 25, 50, 100],
  radiusLabel: "Up to {r} miles",
  filters: ["age", "income5", "home", "employ", "car", "divsep", "lep"],
  profileLabel: "Target audience",
  profiles: [
    { id: "pi", filters: ["age", "employ", "car", "lep"], label: "Personal injury", note: "Employed adults 25 and older who commute by car: personal injury attorney clients over-index at 45–64 (index 117–147; Scarborough), but younger drivers are still a large share of clients.", sel: { age: ["25_34", "35_44", "45_54", "55p"], employ: ["emp"], car: true } },
    { id: "family", filters: ["age", "divsep", "income5"], label: "Family law and divorce", note: "Adults 25–54 who are divorced or separated.", sel: { age: ["25_34", "35_44", "45_54"], divsep: true } },
    { id: "estate", filters: ["age", "home", "income5"], label: "Estate planning and elder law", note: "Homeowners 55 and older with household income of $100K or more: estate planning clients over-index at 55+ (index 140–177), $100K+ (145–318), homeowners (143) and married (139; Scarborough).", sel: { age: ["55p"], home: ["ownlt200", "own200_400", "own400_750", "own750p"], income5: ["100_150", "150p"] } },
    { id: "bankruptcy", filters: ["age", "income5", "home", "employ"], label: "Bankruptcy and debt relief", note: "Adults 25–54 with household income under $50K. Bankruptcy attorney clients over-index among separated (index 223) and divorced (141) adults and under $35K (144; Scarborough).", sel: { age: ["25_34", "35_44", "45_54"], income5: ["lt50"] } },
    { id: "employment", filters: ["age", "employ", "income5"], label: "Employment law", note: "Adults 25 and older in the workforce, employed or recently unemployed: legal service clients overall run near average from 25 to 64 (+1–7% vs. all adults), with 18–24 21% below (AudienceSCAN 2026). They lean $150K+ (+37%), homeowners (+18%) and parents (+26–37%), but that reflects all legal clients, so income is left open for workers bringing employment claims.", sel: { age: ["25_34", "35_44", "45_54", "55p"], employ: ["emp", "unemp"] } }
  ],
  methodology: [
    { title: "Family law audience", body: "Census counts people who are already divorced or separated, not married couples heading toward divorce, so the Family law profile is strongest for custody, support and modification cases." },
    { title: "Home and home value", body: "Owner and renter shares come from Census by the age of the head of household, so they use each age group's own rate; a homeowner 55+ selection uses the share of households headed by someone 55 or older that own their home. Home value bands are the share of owner-occupied homes in each value range in the ZIP." },
    { title: "Employment and commuting", body: "Employment status is the share of people 16 and older. Everyone who commutes by car is employed, so combining Commutes by car with Employed doesn't count employment twice." }
  ]
};
