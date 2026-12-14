/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Travel",
  subtitle: "Pick a center ZIP or town and a radius, then choose the travelers you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "travel-radius",
  profileNoun: "traveler",   // headline: "Adults matching the <profile> traveler profile"
  // Likely buyers in the next 12 months: 20.6 million ocean cruise passengers from the U.S. in 2025 (CLIA), shared out by
  // the profile audience. Counts trips: someone who sails twice counts twice.
  buyers: {
    cruises: { us: 20568100, text: "Cruise passengers likely to sail", basis: "estimated from 2025 U.S. cruise passengers", short: "cruise passengers likely to sail in the next 12 months (est.)" }
  },
  buyersTitle: "Likely cruise passengers in the next 12 months",
  buyersNote: "20.6 million ocean cruise passengers from the U.S. in 2025 (Cruise Lines International Association), shared out by where the profile lives. Counts trips, so repeat cruisers count more than once.",
  buyersMethod: "Shown for Cruises only. Start from the 20.6 million ocean cruise passengers from the U.S. in 2025 (Cruise Lines International Association) and share them out to each ZIP in proportion to the profile audience. It counts trips, so someone who sails twice counts twice. Not shown for hotels, resorts, casinos, tours or visitors bureaus: nearly every household travels in a year, so the figure would repeat the audience, and there's no reliable count of buyers for the others.",
  links: [ { label: "Travel Market Analyzer", url: "./" }, { label: "Home", url: "../analyzers/" } ],
  audienceData: "../shared/audience/zip_audience.json",
  extraData: [
    { url: "../shared/audience/zip_audience_legal.json", label: "Home and employment data" }
  ],
  zipGeo: "../shared/geo/zip/{level}/{id}.json",
  customArea: true, countiesFirst: true, blendScore: true,   // Geography > Custom area: a list or file of ZIPs, counties, towns or locations
  ageSet: "adult",
  radii: [5, 10, 15, 25, 50, 100, 150, 200, 300, 400, 500],
  radiusLabel: "Up to {r} miles",
  filters: ["gender", "age", "income", "kids", "home"],
  profileLabel: "Target audience",
  profiles: [
    { id: "hotels", filters: ["gender", "age", "income", "kids", "home"], label: "Hotels and lodging",
      note: "Adults 25 and older with household income of $100K or more: hotel and motel guests over-index at ages 25–64 and $100K+ (Scarborough), and older travelers are a large share of guests. Includes short-term rental and B&B guests, who skew younger and wealthier. Guests typically travel up to about 150 miles (AdMall).",
      sel: { age: ["25_34", "35_44", "45_54", "55p"], income: ["100_150", "150_200", "200p"] } },
    { id: "resorts", filters: ["gender", "age", "income", "kids", "home"], label: "Resorts",
      note: "Adults 25 and older with household income of $100K or more, since older travelers are a large share of resort guests: resort vacation planners over-index at ages 25–54, $100K+ and among parents (Scarborough). Guests typically travel about 284 miles (AdMall).",
      sel: { age: ["25_34", "35_44", "45_54", "55p"], income: ["100_150", "150_200", "200p"] } },
    { id: "cruises", filters: ["gender", "age", "income", "kids", "home"], label: "Cruises",
      note: "Adults 45 and older with household income of $75K or more: cruise passengers over-index at ages 45+ and $75K+, most of all married couples (Scarborough). Half of cruisers will drive up to 500 miles to a port (AdMall).",
      sel: { age: ["45_54", "55p"], income: ["75_100", "100_150", "150_200", "200p"] } },
    { id: "casinos", filters: ["gender", "age", "income", "home"], label: "Casinos",
      note: "Adults 35 and older with household income of $75K or more: casino visitors over-index at ages 35–64 and $75K+ (Scarborough). Most guests come from within 50 miles (AdMall).",
      sel: { age: ["35_44", "45_54", "55p"], income: ["75_100", "100_150", "150_200", "200p"] } },
    { id: "tours", filters: ["gender", "age", "income", "kids", "home"], label: "Tour operators",
      note: "Adults 55 and older with household income of $100K or more: escorted tour planners over-index most at 65+ (index 162) and $250K+ (183; Scarborough). Customers typically travel up to about 300 miles (AdMall).",
      sel: { age: ["55p"], income: ["100_150", "150_200", "200p"] } },
    { id: "cvb", filters: ["gender", "age", "income", "kids", "home"], label: "Visitors bureaus (tourism marketing)",
      note: "Adults 25–54 with household income of $75K or more: weekend and family vacation planners over-index at ages 25–54, $75K+ and among parents (Scarborough). Visitors typically come from within about 150 miles (AdMall).",
      sel: { age: ["25_34", "35_44", "45_54"], income: ["75_100", "100_150", "150_200", "200p"] } }
  ],
  methodology: [
    { title: "Travel distance", body: "Each audience's note gives the typical distance guests travel for that category (AdMall). Travel businesses draw from far away, so radii run up to 500 miles; a large radius covers many ZIPs and takes a moment to load." },
    { title: "Combining traits", body: "Traits are combined as if they were independent within a ZIP. Traits that go together (higher income and older age, for example) are more common together than that, so a selection that combines them is a conservative estimate." }
  ]
};
