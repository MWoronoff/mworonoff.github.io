/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Healthcare",
  subtitle: "Pick a center ZIP or town and a radius, then choose the patients you want to reach to see how many live there and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "healthcare-radius",
  profileNoun: "patient",   // headline: "Adults matching the <profile> patient profile"
  links: [ { label: "Healthcare Market Analyzer", url: "./" }, { label: "Home", url: "../analyzers/" } ],
  audienceData: "../shared/audience/zip_audience.json",
  extraData: [
    { url: "../shared/audience/zip_audience_health.json", label: "Insurance, hearing, vision and living-alone data" },
    { url: "data/zip_conditions.json", label: "Health condition data", source: "Health conditions: CDC PLACES",
      columns: ["diabetes", "bphigh", "arthritis", "obesity", "depression", "mhlth", "fairpoor", "nodental"] }
  ],
  zipGeo: "../shared/geo/zip/{level}/{id}.json",
  customArea: true, countiesFirst: true, blendScore: true,   // Geography > Custom area: a list or file of ZIPs, counties, towns or locations
  ageSet: "health",
  radii: [2, 5, 10, 15, 25, 50, 100],
  radiusLabel: "Up to {r} miles",
  filters: ["gender", "age", "income5", "insurance", "hearing", "vision", "alone"],
  profileLabel: "Target audience",
  profiles: [
    { id: "primary", filters: ["gender", "age", "insurance", "income5"], label: "Primary care", note: "Adults 18 and older with health insurance. Adults 65+ visit most often, and women 18–64 visit more than men the same age (CDC National Ambulatory Medical Care Survey); private insurance pays for most visits under 65 and Medicare for most at 65+. Use the gender and age filters to focus on a practice's patients. Fair or poor health rates (CDC) show by ZIP. Patients typically travel up to about 20 miles for primary care (AdMall).",
      sel: { age: ["18_34", "35_64", "65_74", "75p"], insurance: ["ins"] }, context: ["fairpoor"] },
    { id: "hospital", filters: ["age", "insurance", "income5"], label: "Hospitals and health systems", note: "Adults 35 and older with health insurance, the core of elective surgery (orthopedics, cardiac and similar); orthopedist patients over-index most at 55+ (index 131–174; Scarborough). Arthritis and high blood pressure rates (CDC) show by ZIP. Scarborough's service-line users point the same way: cardiac care, cancer care, orthopedics and same-day surgery patients over-index at 55+ (index 114–184), neurology at 45+ (113–117).",
      sel: { age: ["35_64", "65_74", "75p"], insurance: ["ins"] }, context: ["arthritis", "bphigh"] },
    { id: "urgent", filters: ["age", "insurance", "income5"], label: "Urgent and emergency care", note: "Families: children and adults 35–64 with health insurance. Income is left open: urgent care users lean $100K+ only mildly, so most patients earn less. Urgent care users over-index at 35–54 (index 108–112), among parents (119) and at $100K+ (125–128; Scarborough). Patients typically travel up to about 20 miles (AdMall).",
      sel: { age: ["u18", "35_64"], insurance: ["ins"] } },
    { id: "pharmacy", filters: ["age", "insurance"], label: "Pharmacy", note: "Adults 35 and older: drug store prescription buyers over-index at 65+ (index 118) and 55–64 (111; Scarborough), but those leans are mild, so 65+ alone would miss most buyers. Diabetes and high blood pressure rates (CDC) show by ZIP. Customers typically shop within about 2 miles (AdMall), so small radii fit best.",
      sel: { age: ["35_64", "65_74", "75p"] }, context: ["diabetes", "bphigh"] },
    { id: "dental", filters: ["age", "income5", "insurance"], label: "Dental", note: "Adults 35 and older with household income of $75K or more and health insurance: dental patients over-index at 55+ (index 108–125; under 45 only 81–90) and $100K+ (122–130; Scarborough). Orthodontics leans the other way: parents of teens (227) and $250K+ (149). The share of adults with no dental visit in the past year (CDC) shows by ZIP. Patients typically travel up to about 30 miles (AdMall). Dental implant patients lean 55+ (116–147) and $100K+ (118–125); teeth whitening and veneer clients 18–44 (114–154) and $250K+ (141; Scarborough).",
      sel: { age: ["35_64", "65_74", "75p"], income5: ["75_100", "100_150", "150p"], insurance: ["ins"] }, context: ["nodental"] },
    { id: "hearing", filters: ["age", "hearing", "income5"], label: "Hearing and audiology", note: "Adults 65 and older with hearing difficulty: hearing aid shoppers are 39% 65+ vs. 23% of all adults (+70%), while 45–64 run 33–35% below average; they also lean male (+10%), homeowners (+12%) and $75K–$149K (+13%; AudienceSCAN 2026). Income is left open, since those leans are mild.",
      sel: { age: ["65_74", "75p"], hearing: true } },
    { id: "eye", filters: ["age", "vision", "income5", "insurance"], label: "Eye care", note: "Adults 35 and older with vision difficulty; optometrist patients over-index at 45+ (index 107–141) and ophthalmologist patients at 65+ (230; Scarborough). Diabetes rates (CDC) show by ZIP. Optical and optometry customers typically travel up to about 20 miles (AdMall). Corrective eye surgery patients over-index sharply at 65+ (index 246; Scarborough).",
      sel: { age: ["35_64", "65_74", "75p"], vision: true }, context: ["diabetes"] },
    { id: "chiro", filters: ["age", "insurance", "income5"], label: "Chiropractic and physical therapy", note: "Adults 35 and older with household income of $75K or more: chiropractic and physical therapy patients over-index at 35+ (index 104–152) and $75K+ (108–126; Scarborough). ZIPs are ranked by the share of adults with arthritis (CDC); obesity shows alongside. Pain management patients also lean 45+ (106–125; Scarborough).",
      sel: { age: ["35_64", "65_74", "75p"], income5: ["75_100", "100_150", "150p"] }, context: ["arthritis", "obesity"], sortBy: "arthritis" },
    { id: "behavioral", filters: ["gender", "age", "insurance"], label: "Behavioral and mental health", note: "Adults 18–34 with health insurance: mental healthcare users over-index at 18–44 (index 133–146; Scarborough). ZIPs are ranked by the share of adults with depression (CDC); frequent mental distress shows alongside. Substance use treatment patients over-index at 25–54 (130–149) and under $35K (171; Scarborough).",
      sel: { age: ["18_34"], insurance: ["ins"] }, context: ["depression", "mhlth"], sortBy: "depression" },
    { id: "medspa", filters: ["gender", "age", "income5"], label: "Med spa and aesthetics", note: "Women 35–64 with household income of $100K or more. Clients typically come from within about 10 miles (AdMall). Non-invasive cosmetic clients over-index among women (116), at 35–54 (127–130) and $250K+ (264); cosmetic surgery patients at 35–54 (114–115) and $250K+ (139; Scarborough).",
      sel: { gender: ["f"], age: ["35_64"], income5: ["100_150", "150p"] } },
    { id: "senior", filters: ["age", "alone", "hearing", "vision", "income5"], label: "Assisted living and home care", note: "Adults 75 and older living alone, the people who need care. The ads usually reach their adult children: caregivers of an aging parent or relative over-index at 45–64 (index 130–153) and among women (124; Scarborough).",
      sel: { age: ["75p"], alone: true } }
  ],
  methodology: [
    { title: "Health condition rates", body: "Diabetes, high blood pressure, arthritis, obesity, depression, frequent mental distress and no dental visit are CDC PLACES estimates of the share of adults in each ZIP, the same rates the Healthcare Market Analyzer scores use (with its county and modeled values where CDC leaves a ZIP blank). They show as ZIP columns with the matching preset. They describe the ZIP, not individual people, so they aren't applied to the audience count, and ad platforms don't allow targeting by health condition." },
    { title: "Insurance, hearing and vision", body: "These come from Census tables published by age, so they use each age group's own rate. Census groups insurance ages slightly differently (under 19 and 19 to 34), so the under-18 and 18–34 rates are close approximations." },
    { title: "Lives alone", body: "Adults living alone in a household, from Census, using the 18–34, 35–64 and 65+ rates. People in nursing homes and other group quarters aren't counted as living alone." }
  ]
};
