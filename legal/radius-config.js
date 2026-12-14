/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Legal",
  subtitle: "Pick a center ZIP or town and a radius, then choose the clients you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "legal-radius",
  profileNoun: "client",   // headline: "Adults matching the <profile> client profile"
  // Likely clients in the next 12 months. Bankruptcy: 549,577 nonbusiness filings in 2025 (U.S. Courts, Table F-5A,
  // 12 months to Dec. 31, 2025), adjusted by each state's filings per household. Divorce: 986,810 women divorced in the
  // past year (ACS 2024, via NCFMR), adjusted by each state's refined divorce rate. Personal injury: 2.42 million people
  // injured in police-reported traffic crashes in 2024 (NHTSA), shown as a range. Each is shared out by the profile audience.
  buyers: {
    bankruptcy: { us: 549577, by: "households", text: "Households likely to file for bankruptcy", stateTable: "buyersBankruptcy", basis: "estimated from 2025 filings" },
    family: { us: 986810, by: "households", text: "Households likely to go through a divorce", stateTable: "buyersDivorce", basis: "estimated from 2024 divorces" },
    pi: { us: 2422195, by: "acs_pop", text: "People likely to be injured in a traffic crash", range: [0.85, 1.15], basis: "estimated range, from 2024 crash injuries; not all hire a lawyer", short: "people likely to be injured in a crash in the next 12 months (est. range)" }
  },
  buyersTitle: "Likely clients in the next 12 months",
  buyersShort: "households likely to need this in the next 12 months (est.)",
  buyersNote: "Bankruptcy: U.S. Courts 2025 nonbusiness filings by state. Divorce: American Community Survey 2024 divorces and state divorce rates (NCFMR). Personal injury: NHTSA 2024 crash injuries. Shared out by households (people for injuries) and adjusted by state.",
  buyersMethod: "Shown for Bankruptcy, Family law and Personal injury. Start from the U.S. yearly count (549,577 nonbusiness bankruptcy filings in 2025, U.S. Courts; 986,810 divorces in 2024, American Community Survey via NCFMR; 2.42 million people injured in traffic crashes in 2024, NHTSA), share it out to each ZIP in proportion to its households (people, for injuries), and adjust by state (bankruptcy filings per household; refined divorce rate). Personal injury is shown as a range (±15%) and counts people injured, not clients: only some hire a lawyer. Not shown for estate planning or employment law, which have no comparable yearly count.",
  buyersBankruptcy: { AK: 0.18, AL: 2.43, AR: 1.33, AZ: 1.04, CA: 0.9, CO: 0.81, CT: 0.59, DC: 0.37, DE: 0.9, FL: 1.15, GA: 1.78, HI: 0.55, IA: 0.65, ID: 0.79, IL: 1.21, IN: 1.57, KS: 0.82, KY: 1.57, LA: 1.29, MA: 0.41, MD: 1.21, ME: 0.21, MI: 1.28, MN: 1.03, MO: 0.98, MS: 1.98, MT: 0.4, NC: 0.52, ND: 0.43, NE: 0.8, NH: 0.36, NJ: 0.91, NM: 0.45, NV: 1.79, NY: 0.65, OH: 1.25, OK: 1.08, OR: 1.1, PA: 0.6, RI: 0.55, SC: 0.57, SD: 0.42, TN: 1.79, TX: 0.73, UT: 1.64, VA: 1.1, VT: 0.24, WA: 0.7, WI: 0.95, WV: 0.56, WY: 0.52 },
  buyersDivorce: { AK: 1.24, AL: 1.27, AR: 1.26, AZ: 1.01, CA: 0.92, CO: 1.04, CT: 1.01, DC: 1.24, DE: 1.11, FL: 1.06, GA: 1.08, HI: 0.92, IA: 0.99, ID: 0.79, IL: 0.91, IN: 1.08, KS: 0.86, KY: 1.19, LA: 1.2, MA: 0.97, MD: 0.98, ME: 0.7, MI: 0.85, MN: 0.85, MO: 0.97, MS: 1.35, MT: 0.82, NC: 0.88, ND: 1.0, NE: 1.14, NH: 1.08, NJ: 0.77, NM: 0.92, NV: 1.4, NY: 0.87, OH: 0.99, OK: 1.46, OR: 1.2, PA: 0.91, RI: 1.18, SC: 0.82, SD: 1.13, TN: 1.15, TX: 1.09, UT: 0.96, VA: 0.93, VT: 1.09, WA: 1.13, WI: 0.76, WV: 1.12, WY: 1.32 },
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
