/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Furniture",
  subtitle: "Pick a center ZIP or town and a radius, then choose the buyers you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "furniture-radius",
  profileNoun: "buyer",   // headline: "Adults matching the <profile> buyer profile"
  // Likely buyers in the next 12 months: 29.5 million U.S. households (22.5%) bought from a furniture store in the past
  // 12 months (Scarborough USA+ 2026 Release 1, household total), shared out by households and adjusted by each measured
  // DMA's own buying rate (1 = U.S. average; "other" = the rest of the country, worked out from the U.S. total).
  // Scarborough asks about any furniture store purchase, not by type, so every profile shows the same any-furniture figure.
  buyers: {
    any: { us: 29473456, by: "households", dmaTable: "buyersDMA", text: "Households likely to buy from a furniture store" },
    living: { us: 29473456, by: "households", dmaTable: "buyersDMA", text: "Households likely to buy from a furniture store (any furniture, not only this type)" },
    bedroom: { us: 29473456, by: "households", dmaTable: "buyersDMA", text: "Households likely to buy from a furniture store (any furniture, not only this type)" },
    mattress: { us: 29473456, by: "households", dmaTable: "buyersDMA", text: "Households likely to buy from a furniture store (any furniture, not only this type)" },
    dining: { us: 29473456, by: "households", dmaTable: "buyersDMA", text: "Households likely to buy from a furniture store (any furniture, not only this type)" },
    outdoor: { us: 29473456, by: "households", dmaTable: "buyersDMA", text: "Households likely to buy from a furniture store (any furniture, not only this type)" },
    baby: { us: 29473456, by: "households", dmaTable: "buyersDMA", text: "Households likely to buy from a furniture store (any furniture, not only this type)" }
  },
  buyersBasis: "estimated from Scarborough furniture buyers",
  buyersShort: "households likely to buy furniture in the next 12 months (est.)",
  buyersNote: "22.5% of U.S. households bought from a furniture store in the past 12 months (Scarborough USA+ 2026 Release 1), adjusted by each measured market's own rate. Any furniture, not by type.",
  buyersMethod: "Start from the 29.5 million U.S. households (22.5%) that bought from a furniture store in the past 12 months (Scarborough USA+ 2026 Release 1), share them out to each ZIP by its households, and adjust by the DMA's own buying rate where Scarborough measures it (83 markets, from 0.68 to 1.36 times the U.S. rate; the rest of the country runs at 0.82). Scarborough asks about any furniture store purchase, not by type, so Living room, Bedroom, Mattress and the other profiles show the same any-furniture figure.",
  buyersDMA: { "501": 1.08, "504": 1.03, "505": 1.03, "506": 1.1, "508": 1.03, "510": 0.83, "511": 1.15, "512": 1.12, "513": 0.68, "514": 0.88, "515": 1.01, "517": 1.04, "518": 0.76, "521": 0.92, "524": 1.01, "527": 0.88, "528": 1.0, "529": 0.72, "532": 0.88, "533": 0.92, "534": 0.95, "535": 0.89, "538": 0.82, "539": 1.07, "541": 0.79, "542": 0.8, "544": 1.15, "547": 0.88, "548": 1.09, "555": 0.83, "556": 0.91, "557": 0.75, "560": 1.04, "561": 1.0, "563": 0.89, "564": 0.91, "566": 0.84, "567": 0.87, "571": 0.98, "573": 0.98, "575": 0.75, "577": 0.8, "602": 1.08, "609": 1.12, "613": 1.03, "616": 1.15, "617": 0.91, "618": 1.13, "622": 0.88, "623": 0.98, "630": 0.87, "635": 1.14, "636": 1.1, "640": 1.07, "641": 1.02, "650": 0.86, "652": 1.3, "658": 0.94, "659": 0.82, "671": 0.73, "678": 0.71, "679": 0.97, "686": 0.69, "693": 0.91, "744": 0.78, "751": 1.28, "752": 1.2, "753": 1.33, "765": 0.97, "770": 1.3, "789": 0.89, "790": 0.98, "800": 0.98, "803": 1.24, "804": 1.07, "807": 1.23, "819": 1.29, "820": 1.14, "825": 1.36, "839": 1.05, "862": 1.19, "866": 0.74, "881": 0.77, "other": 0.82 },
  links: [ { label: "Furniture Market Analyzer", url: "./" }, { label: "Home", url: "../analyzers/" } ],
  audienceData: "../shared/audience/zip_audience.json",
  extraData: [ { url: "../shared/audience/zip_audience_legal.json", label: "Home and home value data" } ],
  zipGeo: "../shared/geo/zip/{level}/{id}.json",
  customArea: true, countiesFirst: true, blendScore: true,   // Geography > Custom area: a list or file of ZIPs, counties, towns or locations
  ageSet: "adult",
  radii: [5, 10, 15, 25, 50, 100],
  radiusLabel: "Up to {r} miles",
  filters: ["age", "income5", "home"],
  profileLabel: "Target audience",
  profiles: [
    { id: "any", label: "Any furniture", note: "Adults 25–54 with household income of $100K or more: furniture buyers over-index at $100K+ (index 118–139) and among parents (137; Scarborough). Furniture store customers typically come from within about 10 miles (AdMall).", sel: { age: ["25_34", "35_44", "45_54"], income5: ["100_150", "150p"] } },
    { id: "living", label: "Sofas and living room", note: "Adults 25–54 with household income of $50K or more, matching Any furniture. Furniture store customers typically come from within about 10 miles (AdMall).", sel: { age: ["25_34", "35_44", "45_54"], income5: ["50_75", "75_100", "100_150", "150p"] } },
    { id: "bedroom", label: "Bedroom furniture", note: "Adults 25–44, the ages most often setting up a new home or a child's room. Furniture store customers typically come from within about 10 miles (AdMall).", sel: { age: ["25_34", "35_44"] } },
    { id: "mattress", label: "Mattresses", note: "Adults 25–54: younger adults move most often, but few 18–24s buy mattresses for their own household. Mattress store customers typically come from within about 20 miles (AdMall).", sel: { age: ["25_34", "35_44", "45_54"] } },
    { id: "dining", label: "Kitchen and dining", note: "Homeowners 35–54. Furniture store customers typically come from within about 10 miles (AdMall).", sel: { age: ["35_44", "45_54"], home: ["ownlt200", "own200_400", "own400_750", "own750p"] } },
    { id: "outdoor", label: "Outdoor and patio", note: "Homeowners 35 and older with household income of $75K or more. Furniture store customers typically come from within about 10 miles (AdMall).", sel: { age: ["35_44", "45_54", "55p"], home: ["ownlt200", "own200_400", "own400_750", "own750p"], income5: ["75_100", "100_150", "150p"] } },
    { id: "baby", label: "Baby and nursery", note: "Adults 25–44: 25–34 is the main age for first-time parents, and many babies are born to parents 35 and older. Furniture store customers typically come from within about 10 miles (AdMall).", sel: { age: ["25_34", "35_44"] } }
  ],
  methodology: [
    { title: "Furniture audiences", body: "Each preset picks the Census ages, income and homeownership that fit its furniture line. You can change any selection after picking a preset." },
    { title: "Home and home value", body: "Owner and renter shares come from Census by the age of the head of household, so they use each age group's own rate. Home value bands are the share of owner-occupied homes in each value range in the ZIP." }
  ]
};
