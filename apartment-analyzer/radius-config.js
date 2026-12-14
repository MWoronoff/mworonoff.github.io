/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Apartments",
  subtitle: "Pick a property's ZIP or town and a radius, then choose the renters you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "apartment-radius",
  profileNoun: "renter",   // headline: "Adults matching the <profile> renter profile"
  // Likely buyers (renters likely to move) in the next 12 months: each ZIP's renter households who moved in most recently
  // (Census ACS 2020-2024, newest move-in group), scaled so the U.S. total matches the annual renter moving rate of 18.3%
  // (Census CPS 2024, via NMHC): x1.943. Narrowed by building type or renter income from each ZIP's own data.
  buyers: {
    all: { local: true, cols: ["r_moved21"], mult: 1.943, share: { num: ["r_5p"], den: "r_tot" }, text: "Renter households in apartment buildings likely to move" },
    luxury: { local: true, cols: ["r_moved21"], mult: 1.943, share: { num: ["rinc_100_150", "rinc_150p"], den: "rinc_tot" }, text: "Renter households earning $100K+ likely to move" },
    mid: { local: true, cols: ["r_moved21"], mult: 1.943, share: { num: ["rinc_35_50", "rinc_50_75", "rinc_75_100"], den: "rinc_tot" }, text: "Renter households earning $35K–$99K likely to move" },
    affordable: { local: true, cols: ["r_moved21"], mult: 1.943, share: { num: ["rinc_lt35", "rinc_35_50"], den: "rinc_tot" }, text: "Renter households earning under $50K likely to move" }
  },
  buyersBasis: "based on how often renters here move",
  buyersShort: "renter households likely to move in the next 12 months (est.)",
  buyersTitle: "Likely movers in the next 12 months",
  buyersNote: "Each ZIP's share of renters who moved in recently (Census ACS 2020–2024), scaled to the U.S. rate of 18.3% of renter households moving each year (Census Current Population Survey 2024, via NMHC). Every move is a new lease. Counts all renter households of that type in the area, not only the profile.",
  buyersMethod: "Shown for All apartments and the three income profiles. Each ZIP's renter households who moved in most recently (Census ACS 2020–2024) are scaled so the U.S. total matches the 18.3% of renter households who move each year (Census Current Population Survey 2024, via NMHC). Every move is a new lease. The figure is narrowed to renters in apartment buildings, or to the profile's renter income, using each ZIP's own data, and covers all such renter households in the area. Not shown for student or 55+ housing, where moving rates differ too much by age.",
  links: [ { label: "Apartment Market Analyzer", url: "./" }, { label: "Home", url: "../analyzers/" } ],
  audienceData: "../shared/audience/zip_audience.json",
  extraData: [ { url: "../shared/audience/zip_audience_legal.json", label: "Renter and owner households by age" },
                { url: "../shared/audience/zip_audience_enroll.json", label: "College enrollment by age" },
               { url: "../shared/audience/zip_audience_apt.json", label: "Renter household data" } ],
  zipGeo: "../shared/geo/zip/{level}/{id}.json",
  customArea: true, countiesFirst: true, blendScore: true,   // Geography > Custom area: a list or file of ZIPs, counties, towns or locations
  ageSet: "adult",
  radii: [5, 10, 15, 25, 100],
  radiusLabels: { 100: "50+ miles (covers up to 100)" },
  radiusLabel: "Up to {r} miles",
  filters: ["age", "renter", "rinc", "rtype", "rmoved", "rburden", "enrolled"],
  profileLabel: "Target audience",
  profiles: [
    { id: "all", filters: ["age", "renter", "rinc", "rtype", "rmoved", "rburden"], label: "All apartments", note: "Adults 18–44 renting in apartment buildings with 5 or more units who moved recently: renters who moved in the past year over-index at 18–34 (index 191–249) and under $50K (123–194; Scarborough). Census flags renters who moved in 2020 or later.", sel: { age: ["18_24", "25_34", "35_44"], rtype: ["apt"], rmoved: true } },
    { id: "luxury", filters: ["age", "rinc", "rtype", "rmoved"], label: "Luxury (renters earning $100K+)", note: "Adults 25–44 renting in apartment buildings, in renter households earning $100K+: renters earning $100K+ over-index at 25–34 (index 202) and 35–44 (129), hold bachelor's or higher degrees (143–168) and work full time (161; Scarborough).", sel: { age: ["25_34", "35_44"], rinc: ["100_150", "150p"], rtype: ["apt"] } },
    { id: "mid", filters: ["age", "rinc", "rtype", "rmoved", "rburden"], label: "Mid-market (renters earning $35K–$99K)", note: "Adults 18–44 renting in apartment buildings, in renter households earning $35K–$99K: renters earning $50K–$99K over-index at 18–44 (index 116–161) and work full time (132), as do renters earning $35K–$49K (107; Scarborough).", sel: { age: ["18_24", "25_34", "35_44"], rinc: ["35_50", "50_75", "75_100"], rtype: ["apt"] } },
    { id: "affordable", filters: ["age", "rinc", "rtype", "rburden"], label: "Income-restricted (renters earning under $50K)", note: "Adults in renter households earning under $50K. Renters earning $35K–$49K are counted here and in Mid-market: they work full time like workforce renters (index 107), but many qualify for income-limited apartments, and they share the under-$35K group's education (bachelor's 54 vs. 30) and young children (142 vs. 137; Scarborough).", sel: { rinc: ["lt35", "35_50"] } },
    { id: "student", filters: ["age", "renter", "rtype", "enrolled"], label: "Student housing (college renters 18–24)", note: "Renters 18–24 enrolled in college or graduate school, in apartment buildings: 18–24 renters who are students or work part time live in apartments (index 328) and townhouses (160), mostly moved in within the past year (353), share larger households (3.4 people, likely roommates) and report household income under $35K (268; Scarborough).", sel: { age: ["18_24"], renter: true, enrolled: true, rtype: ["apt"] } },
    { id: "senior", filters: ["age", "renter", "rinc", "rtype"], label: "55+ active adult (independent living)", note: "Renters 55 and older: they skew widowed (index 296), divorced (295), retired or not employed (156) and household income under $50K (144–212; Scarborough). Income is left open, since active adult communities are often market-rate.", sel: { age: ["55p"], renter: true } }
  ],
  methodology: [
    { title: "Renter rate by age", body: "Census reports whether a household rents by the age of the head of household, so the tool uses each age group's own renter rate. Counts are adults living in renter households." },
    { title: "Advertising rules", body: "Housing ads fall under fair housing rules: Meta and Google don't allow age, gender or ZIP targeting for them, and family status can't be used to select renters. Use these counts to size the market and plan channels that allow geographic targeting, such as streaming TV, programmatic display and direct mail. Age-restricted (55+) communities are an exception for age." },
    { title: "Student housing (college renters 18–24)", body: "College enrollment uses the ZIP's own enrollment rate for 18–24 year-olds (Census counts everyone in college or graduate school, including students in dorms), combined with the renter rate for that age as an estimate of students renting off campus." }
  ]
};
