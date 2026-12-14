/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Home Services",
  subtitle: "Pick a center ZIP or town and a radius, then choose the homeowners you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "home-services-radius",
  profileNoun: "customer",   // headline: "Adults matching the <profile> customer profile"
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
