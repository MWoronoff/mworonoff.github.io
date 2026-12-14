/* Zip Code Radius Tool settings for this analyzer (opened from Geography > Radius on the analyzer page). */
window.ADTAXI_RADIUS = {
  title: "Zip Code Radius Tool - Education",
  subtitle: "Pick a center ZIP or town and a radius, then choose the audience to see how many people it reaches and which ZIPs over-index.",
  logo: "../shared/adtaxi-logo.svg",
  exportName: "higher-ed-radius",
  profileNoun: "student",   // headline: "Adults matching the <profile> student profile"
  // Likely buyers (new students) in the next 12 months: U.S. first-time degree/certificate-seeking students by sector
  // (NCES IPEDS, fall 2022, the latest actual figures by sector), shared out in proportion to the profile audience.
  buyers: {
    fouryear: { us: 1943746, text: "New students likely to start at a four-year college" },
    community: { us: 757064, text: "New students likely to start at a community college" }
  },
  buyersBasis: "estimated from first-time enrollment",
  buyersShort: "new students likely to enroll in the next 12 months (est.)",
  buyersTitle: "Likely new students in the next 12 months",
  buyersNote: "U.S. first-time college students in fall 2022 (NCES IPEDS: 1.94 million at four-year colleges, 757,000 at public two-year colleges), shared out by where the profile lives. Counts students, not households.",
  buyersMethod: "Shown for Four-year colleges and Community colleges. Start from U.S. first-time college students (NCES IPEDS, fall 2022, the latest actual figures by type of school: 1.94 million at four-year colleges, 757,000 at public two-year colleges) and share them out to each ZIP in proportion to the profile audience. Counts students, not households. Not shown for graduate, trade, adult completion or private high school profiles, where comparable national counts aren't published.",
  links: [ { label: "Education Market Analyzer", url: "./" }, { label: "Home", url: "../analyzers/" } ],
  audienceData: "../shared/audience/zip_audience.json",
  extraData: [ { url: "../shared/audience/zip_audience_enroll.json", label: "College enrollment by age" } ],
  zipGeo: "../shared/geo/zip/{level}/{id}.json",
  customArea: true, countiesFirst: true, blendScore: true,   // Geography > Custom area: a list or file of ZIPs, counties, towns or locations
  radii: [5, 10, 15, 25, 50, 100, 200, 300],
  radiusLabel: "Up to {r} miles",
  filters: ["age", "income5", "kids", "parented", "enrolled", "somecollege", "veterans", "hispanic"],
  profileLabel: "Target audience",
  profiles: [
    { id: "fouryear", filters: ["age", "income5", "parented", "hispanic"], label: "Four-year colleges and universities", note: "Ages 15–24 in households with income of $50K or more (the $100K+ lean is mild, and many students' families earn less): parents of teens 12–17, who help choose and pay for a four-year school, over-index at $100K+ (index 110–121; $75K–$99K is 96) and are mostly 35–54 (180–200; Scarborough).", sel: { age: ["15_17", "18_24"], income5: ["50_75", "75_100", "100_150", "150p"] } },
    { id: "community", filters: ["age", "income5", "parented", "somecollege", "veterans", "hispanic"], label: "Community colleges", note: "Ages 18–34 in households with income under $75K.", sel: { age: ["18_24", "25_34"], income5: ["lt50", "50_75"] } },
    { id: "trade", filters: ["age", "income5", "parented", "veterans", "hispanic"], label: "Trade and career schools", note: "Ages 18–34 in households whose head has no college, with household income under $75K: 18–24s who have attended a trade, technical or vocational school over-index among high school graduates (index 178), under $35K (142) and part-time workers (205), and rarely hold a bachelor's degree (26; Scarborough).", sel: { age: ["18_24", "25_34"], parented: ["nocol"], income5: ["lt50", "50_75"] } },
    { id: "graduate", filters: ["age", "income5", "parented", "enrolled", "veterans"], label: "Graduate and professional programs", note: "Ages 18–44 in households whose head has a bachelor's degree or higher, with household income of $75K or more: degree holders going back to school over-index at 18–34 (index 205–249), and adults 25+ with a degree who are going back to school or taking online classes at 25–44 (137–208) and $75K+ (112–146; Scarborough).", sel: { age: ["18_24", "25_34", "35_44"], income5: ["75_100", "100_150", "150p"], parented: ["ba"] } },
    { id: "adult", filters: ["age", "income5", "somecollege", "veterans", "hispanic"], label: "Adult and online degree completion", note: "Ages 25–44 who started college but didn't finish: adults 25+ with some college or an associate degree who are going back to school and taking online classes over-index at 25–44 (index 174–268; 45–54 is 114, 55+ only 8–25; Scarborough). Income is left open, since they're spread across income levels.", sel: { age: ["25_34", "35_44"], somecollege: true } },
    { id: "privatehs", filters: ["age", "income5", "kids", "parented", "hispanic"], label: "Private high schools (parents of students)", note: "Parents: adults 35–54 in households with children, earning $100K or more. Adults in households with children 12–17 are mostly 35–54 (index 180–200, 61% of them; Scarborough), and private school tuition payers skew $150K+ (37.5%, 56% above average) and live in metro areas (89%; AudienceSCAN 2026). For a selective college-prep school, add Bachelor's or higher under Parents' education; leave it off for parish and faith-based schools. Teens themselves can be reached by adding 15–17.", sel: { age: ["35_44", "45_54"], income5: ["100_150", "150p"], kids: true } }
  ],
  methodology: [
    { title: "Graduate program audience", body: "Census doesn't publish, by ZIP, how many people of each age hold a bachelor's degree, so the Graduate profile uses the household head's education. For adults 25–44, who usually head their own household, this is a close stand-in." },
    { title: "Enrollment, veterans and some college", body: "Currently enrolled uses each age group's own college enrollment rate in the ZIP (Census publishes it for 15–17, 18–24, 25–34 and 35+). Veterans count only adults 18+, and Some college, no degree only adults 25+, the groups Census measures them for." }
  ]
};
