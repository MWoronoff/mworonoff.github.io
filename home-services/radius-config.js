/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Home Services",
  subtitle: "Pick a center ZIP or town and a radius, then choose the homeowners you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "home-services-radius",
  profileNoun: "customer",   // headline: "Adults matching the <profile> customer profile"
  // Likely buyers in the next 12 months: homeowners who did each kind of project in 2023 (American Housing Survey, via
  // Harvard JCHS Improving America's Housing 2025, Table A-1), applied to each ZIP's own homeowners (86.9 million U.S. owners). Shown as a range: the low
  // end assumes the 64% of projects done by professionals (Census AHS 2023), the high end counts every project.
  buyers: {
    any: { local: true, cols: ["owners"], mult: 0.2969, text: "Homeowner households likely to take on a home improvement project", range: [0.64, 1] },
    hvac: { local: true, cols: ["owners"], mult: 0.0554, text: "Homeowner households likely to replace or add heating or air conditioning", range: [0.64, 1] },
    roof: { local: true, cols: ["owners"], mult: 0.0478, text: "Homeowner households likely to have roofing work done", range: [0.64, 1] },
    plumb: { local: true, cols: ["owners"], mult: 0.0571, text: "Homeowner households likely to replace plumbing fixtures", range: [0.64, 1] },
    elec: { local: true, cols: ["owners"], mult: 0.038, text: "Homeowner households likely to update wiring, fuse boxes or breakers", range: [0.64, 1] },
    floor: { local: true, cols: ["owners"], mult: 0.063, text: "Homeowner households likely to replace flooring", range: [0.64, 1] },
    windows: { local: true, cols: ["owners"], mult: 0.0454, text: "Homeowner households likely to replace windows or doors", range: [0.64, 1] }
  },
  buyersBasis: "estimated range, from 2023 home projects",
  buyersShort: "homeowner households likely to do this in the next 12 months (est. range)",
  buyersNote: "Homeowners who did each kind of project in 2023 (American Housing Survey, Harvard JCHS). Range: low end = hired out (64% of projects use a professional), high end = all projects. Applied to the homeowners in each ZIP.",
  buyersMethod: "Shown for every profile except Painting, which the survey doesn't count. Start from the number of homeowners who did each kind of project in 2023 (American Housing Survey, via Harvard's Joint Center for Housing Studies: for example 4.8 million HVAC, 4.2 million roofing, 25.8 million any project) and apply that rate to each ZIP's own homeowners (86.9 million owners nationally), so the figure covers all homeowners in the area, not only the profile. Shown as a range because some projects are done by the homeowner: the low end counts the 64% of projects done by professionals (Census, AHS 2023), the high end counts all of them.",
  links: [ { label: "Home Services Market Analyzer", url: "./" }, { label: "Home", url: "../analyzers/" } ],
  audienceData: "../shared/audience/zip_audience.json",
  extraData: [ { url: "../shared/audience/zip_audience_legal.json", label: "Homeowner and home value data" },
               { url: "../shared/audience/zip_audience_home.json", label: "Year built, home type and years in the home data" } ],
  zipGeo: "../shared/geo/zip/{level}/{id}.json",
  ageSet: "adult",
  radii: [5, 10, 15, 25, 50, 100],
  radiusLabel: "Up to {r} miles",
  customArea: true, countiesFirst: true, blendScore: true,   // Geography > Custom area: a list or file of ZIPs, counties, towns or locations (pilot, Oct 2026)
  filters: ["age", "income4", "built", "ownval", "sfd", "longten"],
  profileLabel: "Target audience",
  profiles: [
    { id: "any", label: "Any home service", note: "Homeowners 35 and older in single-family detached homes built before 2000, with household income of $100K or more: households doing or planning home projects over-index at $100K+ (Scarborough).", sel: { income4: ["100_150", "150p"], age: ["35_44", "45_54", "55p"], built: ["pre1980", "80_99"], sfd: true } },
    { id: "hvac", label: "HVAC", note: "Homeowners 35 and older in homes built before 2000, when original systems are due for replacement. Customers typically come from within about 50 miles (AdMall). Narrowed to household income of $100K or more, where these projects over-index (Scarborough).", sel: { income4: ["100_150", "150p"], age: ["35_44", "45_54", "55p"], built: ["pre1980", "80_99"] } },
    { id: "roof", label: "Roofing and gutters", note: "Owners of single-family detached homes built before 2000. Customers typically come from within about 25 miles (AdMall). Narrowed to household income of $100K or more, where these projects over-index (Scarborough).", sel: { income4: ["100_150", "150p"], built: ["pre1980", "80_99"], sfd: true } },
    { id: "plumb", label: "Plumbing", note: "Homeowners in homes built before 1980, when aging pipes and water heaters drive repairs. Customers typically come from within about 35 miles (AdMall). Narrowed to household income of $100K or more, where these projects over-index (Scarborough).", sel: { income4: ["100_150", "150p"], built: ["pre1980"] } },
    { id: "elec", label: "Electrical", note: "Owners of homes built before 1980 worth $200K or more, the likeliest to update wiring and panels. Customers typically come from within about 15 miles (AdMall). Narrowed to household income of $100K or more, where these projects over-index (Scarborough).", sel: { income4: ["100_150", "150p"], built: ["pre1980"], ownval: ["200_400", "400_750", "750p"] } },
    { id: "paint", label: "Painting and wallpaper", note: "Owners of homes worth $200K or more who have lived there since before 2010, the likeliest to hire out repainting. Narrowed to household income of $100K or more, where these projects over-index (Scarborough).", sel: { income4: ["100_150", "150p"], ownval: ["200_400", "400_750", "750p"], longten: true } },
    { id: "floor", label: "Flooring", note: "Owners of homes built before 2000 who have lived there since before 2010, when original floors get replaced. Narrowed to household income of $100K or more, where these projects over-index (Scarborough).", sel: { income4: ["100_150", "150p"], built: ["pre1980", "80_99"], longten: true } },
    { id: "windows", label: "Windows and doors", note: "Owners of single-family detached homes, ages 25 and older (65+ lean away, but older owners are a large share of homeowners), with household income of $100K or more: households replacing or planning to replace windows or doors over-index as owners (index 129–130), in single-family houses (124–128), at $100K–$249K (122–124) and with children under 6 (144–163); planners lean 25–54 (109–115) and away from 65+ (77; Scarborough). Add homes built before 1980 to focus on replacement-age windows. Customers may travel about 50 miles to specialty dealers (AdMall).", sel: { income4: ["100_150", "150p"], age: ["25_34", "35_44", "45_54", "55p"], sfd: true } },
  ],
  methodology: [
    { title: "Year built and home type", body: "Census publishes year built, units in the building and the year the owner moved in for owner-occupied homes in each ZIP, but not by the owner's age. So an owner selection applies each age group's homeownership rate, and the home traits apply the ZIP's share among all owner homes." },
    { title: "Income and home traits", body: "Household income comes from a separate table covering every household, so combining income with homeowner traits assumes they're independent within the ZIP. Owners tend to earn more than renters, so counts of higher-income owners are likely conservative." }
  ]
};
