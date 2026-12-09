"""Writes the Franchise Development Analyzer pages from one template:
  franchise/index.html + radius-config.js            national page (DMAs, metros, counties, ZIPs)
  franchise/<client>/index.html + radius-config.js   each client in data-build/franchise/<client>.json (its territories)
Run after build_franchise.py and build_franchise_geo.js:  python3 data-build/build_franchise_pages.py
"""
import glob, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
V = "20261203s"   # version tag for the shared engine files on these pages (keep in step with the other analyzers)

SUBS = [{"id": "exec", "label": "Multi-unit and master franchise candidates"}, {"id": "owner", "label": "First-time franchise buyers"}]
# AudienceSCAN 2026, Small Business Owners (4.5% of U.S. adults): saw or heard an ad of each type that led them to take
# action in the past 30 days, vs. all U.S. adults. The closest AudienceSCAN group to franchise candidates.
SBO_ROWS = [
    ["Ad on a social network", 41.2, 35.9],
    ["Streaming TV advertising (such as Hulu, Pluto TV or YouTube TV)", 41.3, 36.7],
    ["Ad on search results pages (like on Google, Yahoo or Bing)", 39.2, 35.8],
    ["Television (traditional, including cable or satellite subscription)", 38.9, 34.7],
    ["Mobile phone app or text message", 38.8, 36.6],
    ["Ad that plays before or during the video you want to watch", 37.5, 31.1],
    ["Ads/Coupons in your mailbox", 34.3, 29.9],
    ["Emailed ad or newsletter", 33.7, 28.6],
    ["Online display ads (banners and pop-up ads)", 33.0, 30.0],
    ["Text link ad on a website", 31.6, 27.3],
    ["Ad on a podcast", 30.4, 22.7],
    ["Outdoor ad/sign/billboard/transit", 29.7, 23.6],
    ["Newspaper (print, online, mobile or tablet)", 29.2, 23.5],
    ["Advertising circulars in your mailbox or inserted in the newspaper", 29.1, 27.2],
    ["Radio (over-the-air, online, mobile or tablet)", 28.1, 25.5],
    ["Magazine (print, online, mobile or on tablet)", 26.5, 21.5],
    ["Ads at movie theater", 24.7, 21.5],
]
# AudienceSCAN 2026 (AdMall reports supplied Oct 26 2026), same question and the same all-adults column as above.
# Executive Managers: 8.9% of U.S. adults. Financial/Retirement Planning Clients: 10.2% (plan to pay for financial or
# retirement planning services within a year).
EXEC_ROWS = [
    ["Streaming TV advertising (such as Hulu, Pluto TV or YouTube TV)", 57.2, 36.7],
    ["Mobile phone app or text message", 54.3, 36.6],
    ["Ad on a social network", 56.1, 35.9],
    ["Ad on search results pages (like on Google, Yahoo or Bing)", 53.7, 35.8],
    ["Television (traditional, including cable or satellite subscription)", 52.4, 34.7],
    ["Ad that plays before or during the video you want to watch", 47.1, 31.1],
    ["Online display ads (banners and pop-up ads)", 50.6, 30.0],
    ["Ads/Coupons in your mailbox", 42.1, 29.9],
    ["Emailed ad or newsletter", 46.3, 28.6],
    ["Text link ad on a website", 44.8, 27.3],
    ["Advertising circulars in your mailbox or inserted in the newspaper", 41.2, 27.2],
    ["Radio (over-the-air, online, mobile or tablet)", 42.2, 25.5],
    ["Outdoor ad/sign/billboard/transit", 42.3, 23.6],
    ["Newspaper (print, online, mobile or tablet)", 42.6, 23.5],
    ["Ad on a podcast", 44.5, 22.7],
    ["Magazine (print, online, mobile or on tablet)", 41.0, 21.5],
    ["Ads at movie theater", 43.6, 21.5],
]
FIN_ROWS = [
    ["Streaming TV advertising (such as Hulu, Pluto TV or YouTube TV)", 44.0, 36.7],
    ["Mobile phone app or text message", 41.4, 36.6],
    ["Ad on a social network", 43.4, 35.9],
    ["Ad on search results pages (like on Google, Yahoo or Bing)", 43.3, 35.8],
    ["Television (traditional, including cable or satellite subscription)", 41.7, 34.7],
    ["Ad that plays before or during the video you want to watch", 37.6, 31.1],
    ["Online display ads (banners and pop-up ads)", 35.9, 30.0],
    ["Ads/Coupons in your mailbox", 36.3, 29.9],
    ["Emailed ad or newsletter", 36.2, 28.6],
    ["Text link ad on a website", 32.9, 27.3],
    ["Advertising circulars in your mailbox or inserted in the newspaper", 34.2, 27.2],
    ["Radio (over-the-air, online, mobile or tablet)", 30.1, 25.5],
    ["Outdoor ad/sign/billboard/transit", 29.1, 23.6],
    ["Newspaper (print, online, mobile or tablet)", 30.6, 23.5],
    ["Ad on a podcast", 29.6, 22.7],
    ["Ads at movie theater", 26.8, 21.5],
    ["Magazine (print, online, mobile or on tablet)", 28.7, 21.5],
]
# No AudienceSCAN group is exactly a franchise candidate, so each owner profile blends the closest groups, weighted by fit
# (approved Oct 26 2026). The groups overlap and AudienceSCAN doesn't publish the overlap, so the blend is a weighted
# estimate, not a measured group; the panel says so and shows each group's figure.
GROUPS = {"execm": ("Executive managers", EXEC_ROWS), "fin": ("Financial planning clients", FIN_ROWS), "sbo": ("Small business owners", SBO_ROWS)}
BLEND_W = {"exec": [("execm", 0.50), ("fin", 0.25), ("sbo", 0.25)], "owner": [("execm", 0.25), ("fin", 0.25), ("sbo", 0.50)]}


def blend(sub):
    w = BLEND_W[sub]
    by = {g: {r[0]: r[1] for r in GROUPS[g][1]} for g, _ in w}
    rows = [[lab, round(sum(by[g][lab] * x for g, x in w), 1), us] for lab, _, us in SBO_ROWS]
    parts = [{"short": GROUPS[g][0], "weight": x, "values": [by[g][r[0]] for r in rows]} for g, x in w]
    names = ", ".join(f"{GROUPS[g][0].lower()} {round(x * 100)}%" for g, x in w)
    noun = "likely franchise candidates (blended estimate: " + names + ")"
    return {"short": "Blended estimate", "audience": "blended: " + names, "noun": noun, "rows": rows, "blend": parts,
            "blendNote": "Blended estimate: " + names + " (national AudienceSCAN groups closest to this owner profile, weighted by fit). The groups overlap, so this is a weighted estimate, not a measured group; point to a row for each group's figure."}


# Persona, national level: AudienceSCAN 2026 Lifestyle profiles (who they are), blended with the same weights as the ad
# response. Values are % of each group; "us" is all U.S. adults. Age shares add 25-34 + 35-44 and 45-54 + 55-64.
DEMO = {  # label: (execm, fin, sbo, all U.S.)
    "Men": (64.8, 55.8, 54.1, 50.0),
    "Age 25–44": (57.1, 34.1, 41.9, 34.4),
    "Age 45–64": (34.5, 34.6, 34.9, 30.9),
    "Household income $150K+": (53.0, 39.2, 31.8, 24.0),
    "Own their home": (90.0, 80.5, 72.3, 63.0),
    "Live in a city": (66.4, 43.1, 39.8, 38.9),
    "Live in a suburb": (27.3, 43.0, 41.5, 41.8),
}
SBO_GOALS = [("Want to start a business in the next year", 14.7, 9.5), ("Want to invest more", 23.9, 18.7), ("Plan to buy an investment property", 8.8, 5.7)]


def persona_national(sub):
    w = dict(BLEND_W[sub]); idx = {"execm": 0, "fin": 1, "sbo": 2}
    items = [[lab, round(sum(v[idx[g]] * x for g, x in w.items()), 1), v[3]] for lab, v in DEMO.items()]
    names = ", ".join(f"{GROUPS[g][0].lower()} {round(x * 100)}%" for g, x in BLEND_W[sub])
    return {"tag": "National survey \u00b7 blended AudienceSCAN groups", "weights": "blended " + names, "items": items,
            "mindset": {"title": "Small business owners' plans (national)", "items": [list(x) for x in SBO_GOALS]}}


PERSONA = {
    "titles": {"exec": "The established executive household", "owner": "The established professional household"},
    "kickers": {"exec": "Master franchise candidate household", "owner": "First-time franchise buyer household"},
    "rates": ["ba", "grad", "mgmt", "hi200", "cg", "married", "kids", "sfd", "val500", "vets"],
    "national": {"exec": persona_national("exec"), "owner": persona_national("owner")},
    "source": "Sources: Census ACS 5-year 2020–2024, IRS Statistics of Income 2022, 2026 AudienceSCAN® (Executive Managers, Financial/Retirement Planning Clients and Small Business Owners).",
}


AD_RESPONSE = {
    "title": "How likely franchise candidates respond to advertising",
    "source": "2026 AudienceSCAN® study",
    "note": "National survey data: the percent who saw or heard an ad of each type that led them to take action in the past 30 days. Percentages are based on all U.S. adults and on everyone in each group, not on users of each medium. \"Vs. average\" is how much more likely than all U.S. adults (a percent difference, not percentage points). Executives report more ad response on every medium, so the order of media matters more than how far above average they sit. The same national figures apply to every market.",
    "subs": {"exec": blend("exec"), "owner": blend("owner")},
}
# Proposal wording for franchise development (shared/radius.js reads cfg.proposal)
PROPOSAL = {
    "nouns": {"exec": "households that fit the master franchise candidate profile", "owner": "households that fit the first-time franchise buyer profile"}, "audCol": "Prospect households",
    "goals": {"awareness": "Awareness among potential franchise owners in the top candidate ZIPs",
              "leads": "Qualified franchise inquiries and discovery calls",
              "online": "Visits to the franchise opportunity site and completed inquiry forms",
              "offline": "Discovery calls and Discovery Day attendance",
              "growth": "New potential owners plus captured franchise searches"},
    "jobs": {"search": "Captures people already researching franchise ownership, such as \"franchise opportunities\" and searches for the concept's category.",
             "social": "Reaches the owner profile by age, income and location in the top candidate ZIPs, with lead forms that pre-qualify on capital and timeline.",
             "ctv": "Tells the ownership story on the big screen to households in the top candidate ZIPs.",
             "youtube": "Video that explains the opportunity to people researching business ownership, targeted by interest and ZIP.",
             "display": "Keeps the opportunity in front of the owner profile across websites and apps in the top candidate ZIPs.",
             "retarget": "Brings back visitors to the franchise site who haven't inquired yet; franchise decisions take months.",
             "audio": "Reaches commuting professionals with the ownership message during podcasts and streaming audio.",
             "dooh": "Builds local presence for the brand where candidates work and commute."},
    "drives": "visits to the franchise site and branded searches",
    "note": "Franchise leads: the 2026 Annual Franchise Development Report puts average cost per lead at $142 to $802 and average cost per franchise sale at $6,700 to $25,145, depending on the sector; this proposal doesn't forecast sales.",
}
SOURCES = [
    {"label": "Nielsen Scarborough USA+ 2026 Release 1 (small business owner profile)"},
    {"label": "Census American Community Survey 5-year (age of householder by household income, educational attainment, occupation, veterans)", "url": "https://www.census.gov/programs-surveys/acs"},
    {"label": "IRS Statistics of Income, individual income tax ZIP Code data", "url": "https://www.irs.gov/statistics/soi-tax-stats-individual-income-tax-statistics-zip-code-data-soi"},
    {"label": "Census ZIP Code Business Patterns", "url": "https://www.census.gov/programs-surveys/cbp.html"},
    {"label": "Census LEHD Origin-Destination Employment Statistics (jobs by industry)", "url": "https://lehd.ces.census.gov/data/"},
]


# Site-version check (same snippet as the other analyzer pages): an old saved copy reloads once when shared/version.json changes
SITE_V = "20261203s"
SITE_CHECK = '<script>/* site-version: if this page is an old saved copy, reload it once with the current version (shared/version.json; bump both on each release) */\n(function(){var V="@SITEV@";try{fetch("@UP@shared/version.json?t="+Date.now(),{cache:"no-store"}).then(function(r){return r.json();}).then(function(j){if(!j||!j.v||j.v===V)return;var k="az-v-"+j.v;try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,"1");}catch(e){}var u=new URL(location.href);u.searchParams.set("_v",j.v);location.replace(u.toString());}).catch(function(){});}catch(e){}})();</script>\n'


def page(cfg, title, depth):
    up = "../" * depth
    vcheck = SITE_CHECK.replace("@SITEV@", SITE_V).replace("@UP@", up)
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<script src="/shared/gate.js?v=6"></script>
{vcheck}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="robots" content="noindex">
<link rel="icon" href="{up}shared/adtaxi-logo.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap">
<link rel="stylesheet" href="{up}shared/vendor/leaflet-1.9.4/leaflet.css">
<link rel="stylesheet" href="{up}shared/engine.css?v={V}">
<link rel="stylesheet" href="{up}shared/depth.css?v={V}">
</head>
<body>
<div id="app"><p class="az-loading">Loading the {title}…</p></div>
<script src="{up}shared/vendor/leaflet-1.9.4/leaflet.js"></script>
<script src="{up}shared/vendor/topojson-client-3.1.0.min.js"></script>
<script src="{up}shared/engine.js?v={V}"></script>
<script src="radius-config.js?v={V}"></script>
<script>
AdtaxiAnalyzer.start({json.dumps(cfg, indent=1, ensure_ascii=False)});
</script>
</body>
</html>
"""


def radius_cfg(title, export, depth, links):
    up = "../" * depth
    return {
        "title": title, "subtitle": "Pick a center ZIP or town and a radius (or map a custom area), then choose the owner profile to see how many candidate households live there and which ZIPs over-index.",
        "logo": f"{up}shared/adtaxi-logo.svg", "exportName": export, "links": links,
        "audienceData": f"{up}shared/audience/zip_audience.json",
        "extraData": [{"url": f"{up}shared/audience/zip_audience_fin.json", "label": "Tax return data", "source": "IRS Statistics of Income ZIP data"},
                      {"url": f"{up}shared/audience/zip_audience_inc.json", "label": "Household income at $125K and ages 55–64", "source": "Census ACS household income (B19001) and sex by age (B01001)"},
                      {"url": f"{up}shared/audience/zip_audience_hh.json", "label": "Households by householder age and income", "source": "Census ACS age of householder by household income (B19037) and home value (B25075)"}],
        "zipGeo": f"{up}shared/geo/zip/{{level}}/{{id}}.json",
        "planScript": f"{up}shared/media-plan.js?v={V}", "mediaMixUrl": f"{up}media-mix/", "planCategory": "none",
        "customArea": True, "countiesFirst": True, "blendScore": True,
        # LinkedIn on the Franchise analyzer only (shared/media-plan.js extend). Adtaxi's rate card has no LinkedIn line yet:
        # $3,000 minimum and 20% management fee are placeholders (Oct 27 2026) until Adtaxi confirms; both editable in Edit rates.
        # CPM: 2026 median, Benly LinkedIn Ads cost benchmarks ($45; range $25-95).
        "planExtend": {"channels": {"linkedin": {"label": "LinkedIn", "short": "LinkedIn", "role": "consideration", "prog": False, "term": 3, "color": "#0a66c2", "placeholder": True,
                                                 "job": "Reaches professionals by job title, seniority, industry and company size: the closest match to the executives and business owners who buy franchises, with lead forms that fill from their profiles."}},
                       "weights": {"leads": {"linkedin": 28}, "awareness": {"linkedin": 10}, "growth": {"linkedin": 15}},
                       "minimums": {"linkedin": 3000}, "mgmtPct": {"linkedin": 0.20}, "cpm": {"linkedin": 45}, "tiers": ["Tier 3", "Tier 2", "Strategic"]},
        "ageSet": "householder", "hhCount": True, "spreadBy": "score", "persona": PERSONA,
        # Households counted directly (Census B19037); share and index are against all households
        "audienceUnit": "households", "shareLabel": "Share of households", "shareShort": "Share", "radii": [5, 10, 15, 25, 50, 100], "radiusLabel": "Up to {r} miles",
        "filters": ["age", "income8", "veterans"],
        "profileLabel": "Owner profile", "proposal": PROPOSAL,
        # The count is a planning pool (everyone who fits the age and income box), not a count of likely buyers
        "audienceNoun": "Qualified households", "audienceFit": "fit the {profile} profile by householder age and household income", "leadWithIndex": True,
        "summaryNote": "A planning pool, not a buyer count: only a small fraction of qualified households buy a franchise in any year. The index shows where candidates are most concentrated, so use it to decide where to spend.",
        "profiles": [
            {"id": "exec", "label": "Multi-unit and master franchise candidates", "note": "Households headed by someone 45–64 earning $125K+, counted directly by Census, including first-time franchise buyers (add 25–44 to widen). ZIP-wide signals feed the Score in two equal groups: affluence ($200K+ income, capital gains) and background (bachelor's degrees, managers). Self-employment and $500K+ homes show for context.",
             "sel": {"age": ["4564"], "income8": ["125_150", "150_200", "200p"]}, "context": ["hi200", "cg", "selfemp", "ba", "mgmt", "val500"],
             "scoreGroups": [["hi200", "cg"], ["ba", "mgmt"]]},
            {"id": "owner", "label": "First-time franchise buyers", "note": "Households headed by someone 25–64 earning $100K+, counted directly by Census: small business owners over-index at 35–64, $100K+ and with a bachelor's degree or more (Scarborough). ZIP-wide signals feed the Score in two equal groups: affluence ($200K+ income) and background (bachelor's degrees); self-employment and $500K+ homes show for context.",
             "sel": {"age": ["2544", "4564"], "income8": ["100_125", "125_150", "150_200", "200p"]}, "context": ["hi200", "ba", "selfemp", "val500"],
             "scoreGroups": [["hi200"], ["ba"]]}],
        "methodology": [
            {"title": "Who counts", "body": "Counts are households, by the householder's age and the household's income, taken directly from one Census table (age of householder by household income), so an age and income selection is a count, not an estimate. One household is one potential buyer. Census groups householders as 25 to 44, 45 to 64 and 65 and older. Share and index compare qualified households with all households. Census doesn't publish net worth or job titles by ZIP, so household income stands in for capital, and the ZIP-wide signals in the Score add the rest."},
            {"title": "Qualified households vs. buyers", "body": "Qualified households are every household that fits the owner profile's age and income, the pool that ads can reach. Only a small fraction buy a franchise in any year (the industry adds roughly 12,000 to 13,000 net new units a year, and many go to existing multi-unit owners), so the count sizes the reachable audience, not the number of buyers. The index is the better guide to where to spend."},
            {"title": "Age", "body": "Most people who buy a business are 40 to 60 (BizBuySell Small Business Study). Census reports householders only as 25 to 44, 45 to 64 and 65 and older, so master franchise candidates use 45 to 64 (the same group as the market scores) and first-time buyers use 25 to 64."},
            {"title": "ZIP-wide rates", "body": "The $200K+ income, capital gains and self-employment figures are IRS shares of tax returns in each ZIP, and $500K+ homes is the Census share of owner-occupied homes valued at $500,000 or more. Bachelor's+ is the Census share of adults 25+ with a bachelor's degree or higher, and Managers is the Census share of employed people in management occupations. They describe the ZIP, not individual households, so they aren't applied to the count; they count toward the Score instead. Census doesn't publish education by age and income for ZIPs, and degrees are far more common among high earners than among all adults, so applying the ZIP rate would badly undercount."},
            {"title": "Score", "body": "The Score (0–100) ranks the trade area's counties and ZIPs against each other: 40% index (how concentrated candidates are), 30% estimated audience (how many there are) and 30% the profile's ZIP-wide signals (master franchise candidates: two equal groups, affluence = $200K+ income and capital gains, background = bachelor's+ and managers; first-time buyers: $200K+ income). Grouping keeps overlapping signals from counting twice: across ZIPs, $200K+ income, capital gains and bachelor's+ rise and fall together. Self-employment shows for context only: the IRS count mixes gig and side income with business owners, so it barely varies with income across ZIPs and, in market scores, would lift border and Gulf Coast markets with much gig work rather than places with more franchise candidates. Dividends (which track capital gains almost exactly) and homes owned free and clear (most common in older, rural, lower-value areas, so it ran opposite to candidate concentration) were tested and left out. $500K+ homes shows for context only: it mostly repeats income and tilts toward high-cost areas. Each part is a percentile among the area's counties or ZIPs, so the same ZIP can score differently in a different trade area. Counties come first, then ZIPs. ZIPs and county parts under 1,000 residents aren't scored."},
            {"title": "Reaching these candidates", "body": "Census doesn't publish job titles or net worth by ZIP, so these counts describe the owner profile by age and household income. Use the top ZIPs to set the geography for search, Meta, streaming TV, programmatic display and direct mail, and to pick where a franchise's markets have the most candidates."}],
    }


def measures(client):
    L_ALL = ["territory", "dma", "metro", "county", "zip"] if client else ["dma", "metro", "county", "zip"]
    L_MKT = [l for l in L_ALL if l != "zip"]
    buyers = client["buyers"]["label"] if client else "Businesses with employees"
    bhelp = client["buyers"]["help"] if client else "All businesses with paid employees (Census ZIP Code Business Patterns): the base of potential customers for a business-to-business franchise."
    score_help = ("0–100. Candidates 50%, Territory Opportunity 30%, Competition 20%, each a percentile among areas at the same level. The total is then scaled so the strongest area at each level scores 100 and the weakest 0. ZIPs use Candidates only. Counties under 10,000 residents aren't ranked."
                  if client else "0–100. Candidates 62.5%, Market Opportunity 37.5% (each a percentile among areas at the same level). The total is then scaled so the strongest area at each level scores 100 and the weakest 0. ZIPs use Candidates only. Counties under 10,000 residents aren't ranked.")
    m = [
        {"key": "score", "label": "Franchise Opportunity Score", "short": "Score", "format": "score", "perSub": True, "levels": L_ALL, "help": score_help},
        {"key": "demand", "label": "Candidates", "short": "Candidates", "format": "score", "perSub": True, "levels": L_ALL,
         "help": "Average of the percentiles for this owner profile's inputs (see How scores work)."},
        {"key": "category", "label": "Territory Opportunity" if client else "Market Opportunity", "short": "Opportunity", "format": "score", "perSub": True, "levels": L_MKT,
         "help": f"Average of the percentiles for {buyers.lower()}, the jobs at them, and those businesses per 1,000 residents: the customers a franchisee would sell to."},
    ]
    if client:
        m += [{"key": "comp", "label": "Competition", "short": "Compete", "format": "score", "perSub": True, "levels": L_MKT,
               "help": f"Percentile of {client['competitors']['label'].lower()} per 1,000 buyer businesses, reversed: fewer competitors scores higher."},
              {"key": "under", "label": "Underserved", "short": "Underserved", "format": "text", "perSub": True, "levels": L_MKT,
               "help": "Strong candidate supply (70th percentile or higher) with few competitors per buyer business (30th percentile or lower). Shown, not scored."}]
    m += [
        {"key": "x125", "label": "Householders 45–64 earning $125K+", "short": "Execs 45–64", "format": "int", "subs": ["exec"],
         "help": "Households headed by someone 45–64 with income of $125K or more (Census ACS): the established, capitalized candidates for a master or multi-unit franchise."},
        {"key": "x125_share", "label": "Share of householders 45–64 earning $125K+", "format": "pct", "subs": ["exec"]},
        {"key": "hi200_share", "label": "Share of tax returns with income of $200K+", "format": "pct", "subs": ["exec"], "help": "IRS, area-level: how common high incomes are here."},
        {"key": "cg_share", "label": "Share of tax returns with capital gains", "format": "pct", "subs": ["exec"], "help": "IRS, area-level: a sign of investable assets beyond salary."},
        {"key": "o100", "label": "Householders 25–64 earning $100K+", "short": "Buyers 25–64", "format": "int", "subs": ["owner"],
         "help": "Households headed by someone 25–64 with income of $100K or more (Census ACS)."},
        {"key": "o100_share", "label": "Share of householders 25–64 earning $100K+", "format": "pct", "subs": ["owner"]},
        {"key": "avg_wage", "label": "Average salary per wage earner", "format": "money", "help": "IRS wages divided by returns with wages, area-level: higher where more corporate and professional earners live."},
        {"key": "ba_share", "label": "Share of adults 25+ with a bachelor's degree or higher", "format": "pct", "subs": ["exec", "owner"],
         "help": "Census ACS, area-level. A master franchisee recruits and supports sub-franchisees, so a professional background matters; small business owners also over-index with a bachelor's degree or more (Scarborough index 126–141)."},
        {"key": "mgmt_share", "label": "Share of workers in management occupations", "format": "pct", "subs": ["exec"],
         "help": "Census ACS, area-level: employed people 16+ working as managers (operations, sales, general and top executives and others). The closest public measure of the management background a master franchisee needs."},
        {"key": "selfemp_share", "label": "Share of tax returns with self-employment income", "format": "pct",
         "help": "IRS, area-level: returns reporting business or self-employment income. Shown, not scored: it mixes gig and side income with business owners, so it doesn't track franchise candidates."},
        {"key": "married_share", "label": "Share of households that are married couples", "format": "pct", "subs": ["owner"], "help": "Census ACS. Most new franchise buyers are married, often with a spouse's income covering household costs while the business starts."},
        {"key": "vets", "label": "Veterans", "format": "int", "help": "Civilian veterans 18+ (Census ACS). Many franchise systems offer veteran discounts (VetFran). Shown, not scored."},
        {"key": "vet_share", "label": "Share of adults who are veterans", "format": "pct"},
        {"key": "buyers", "label": buyers, "short": "Buyers", "format": "int", "help": bhelp},
        {"key": "buyer_jobs", "label": "Jobs at those businesses", "short": "Jobs", "format": "int", "help": "Jobs located in these industries (Census LODES): a measure of facility size and activity."},
        {"key": "buyers_per1k", "label": f"{buyers} per 1,000 residents", "format": "dec1"},
    ]
    if client:
        cl = client["competitors"]["label"]
        m += [{"key": "est", "label": cl, "short": "Competitors", "format": "int", "perSub": True, "help": client["competitors"]["help"]},
              {"key": "per1k", "label": f"{cl} per 1,000 buyer businesses", "format": "dec1", "perSub": True}]
    m += [{"key": "population", "label": "Population", "format": "int"},
          {"key": "households", "label": "Households", "format": "int"},
          {"key": "density", "label": "Households per square mile", "short": "HH/sq mi", "format": "int"}]
    return m


def methodology(client):
    out = [{"title": "Franchise Opportunity Score", "body": [
        "Where are a franchise system's best owner candidates, and which " + ("territories" if client else "markets") + " deserve the most franchise-development ad dollars?",
        ("Score = 50% Candidates + 30% Territory Opportunity + 20% Competition." if client else "Score = 62.5% Candidates + 37.5% Market Opportunity.")
        + " Each part is a percentile (0–100) against areas at the same level. The total is then scaled so the strongest area at each level scores 100 and the weakest 0 (a market’s ZIPs: its best ZIP is 100); rankings don’t change. No score is shown when a part has no data."]},
        {"title": "Candidates", "body": [
            "Master franchise candidates, first-time or not: householders 45–64 earning $125K+ (count and share), the IRS shares of returns with income of $200K+ and with capital gains, the IRS average salary per wage earner, the share of adults 25+ with a bachelor's degree or higher, and the share of workers in management occupations (a master franchisee recruits and supports sub-franchisees, so professional and management background matters). Each input counts equally. Census reports householder age only as 25–44 and 45–64, so the score uses 45–64, as does the Trade area.",
            "First-time franchise buyers: householders 25–64 earning $100K+ (count and share), the IRS average salary per wage earner (corporate earners, who make up most first-time buyers), the share of married-couple households (the dual-income cushion many new owners rely on) and the share of adults 25+ with a bachelor's degree or higher. These follow Nielsen Scarborough USA+ 2026 small business owners (index 100 = average): ages 35–64 (122–143), household income of $100K+ (127–196), a bachelor's degree or more (126–141), married (120) and homeowners (120). Self-employment isn't scored: Scarborough's self-employed skew part-time (index 292), so it mixes gig work with business owners. Census groups householders 25–44 together, so the score starts at 25, as does the Trade area.",
            "Census doesn't publish net worth, liquid capital or job titles for areas, so household income and investment income stand in for them. IRS figures are area-level rates, not facts about individuals."]},
        {"title": "Territory Opportunity" if client else "Market Opportunity", "body":
            (client["buyers"]["help"] + " " if client else "All businesses with paid employees. ") +
            "Half count, half concentration: establishments and the jobs at them (count), and establishments per 1,000 residents."}]
    if client:
        out.append({"title": "Competition", "body": client["competitors"]["help"] + " Reversed, so fewer competitors scores higher. Other franchise systems recruiting the same candidates aren't separable in Census data."})
        out.append({"title": "Territories", "body": [client["territorySource"],
            "Each territory is drawn from Census geography: a whole state, a Census metro area (only the part in the listed state), or a county. These are provisional until " + client["client"] + "'s own county lists are in; see each territory's note.",
            client["pendingNote"] + " " + ", ".join(client["pending"]) + "."]})
    if client:
        out.append({"title": "ZIPs in market", "body": "Pick a territory, then ZIPs in market to rank its ZIPs by Candidates, for geographic targeting. ZIPs under 500 residents, or mostly group quarters, are shown but not ranked."})
    else:   # drill-down navigation (engine cfg.drill)
        out.append({"title": "Finding markets", "body": "Start with the U.S. totals and the DMAs ranked under them. Look inside a DMA to rank its metros, counties and ZIPs within that market; look inside a metro for its counties and ZIPs, or a county for its ZIPs. The breadcrumb above the map steps back. Metros that reach past a DMA's edge are marked Partly outside. Tick boxes in any list (DMAs, metros, counties or ZIPs) to build one combined trade area; each ZIP is counted once. ZIPs are ranked by Candidates only. ZIPs under 500 residents, or mostly group quarters, are shown but not ranked."})
    return out


def analyzer_cfg(client):
    depth = 2 if client else 1
    up = "../" * depth
    nat = "../" if client else ""
    title = client["title"] if client else "Franchise Development Analyzer"
    links = ([{"label": "All U.S. markets", "url": "../"}] if client else []) + \
            [{"label": "Home", "url": f"{up}analyzers/"}]
    if client:
        levels = {"us": {"label": "U.S.", "data": "data/us.json"},
                  "territory": {"label": "Territory", "data": "data/territory.json", "geo": "geo/territory.topo.json", "idField": "territory_id"},
                  "zip": {"label": "ZIPs in territory", "data": "data/zip/{level}/{id}.json", "geo": "geo/zip/{level}/{id}.json", "idField": "zip"}}
    else:
        levels = {"us": {"label": "U.S.", "data": "data/us.json"},
                  "dma": {"label": "DMA", "data": "data/dma.json", "geo": "../shared/geo/dma.topo.json", "idField": "dma_code"},
                  "metro": {"label": "Metro", "data": "data/metro.json", "geo": "../shared/geo/metro.topo.json", "idField": "cbsa_code"},
                  "county": {"label": "County", "data": "data/county.json", "geo": "../shared/geo/county.topo.json", "idField": "fips"},
                  "uszip": {"label": "ZIP", "data": "data/zip_us.json", "points": True},   # national top ZIPs (build_us_top_zips.py)
                  "zip": {"label": "ZIPs in market", "data": "data/zip/{level}/{id}.json", "geo": "../shared/geo/zip/{level}/{id}.json", "idField": "zip"}}
    cfg = {
        "title": title,
        "subtitle": (f"Where {client['client']}'s best owner candidates are: Franchise Opportunity Scores for its available {client['territoryNounPlural']} and the ZIPs inside them, to focus franchise-development ad dollars."
                     if client else "Where franchise systems' best owner candidates are: Franchise Opportunity Scores for DMAs, metros, counties and ZIPs, by owner profile, to focus franchise-development ad dollars."),
        "logo": f"{up}shared/adtaxi-logo.svg", "exportName": "franchise-" + client["id"] if client else "franchise", "links": links,
        "radiusDefault": 25, "radiusProfiles": True, "defaultLevel": "us", "usMapLevel": "territory" if client else "dma", "drill": not client,
        # ZIPs across several selected DMAs are re-ranked in the page with the same inputs as build_franchise.py SUBCATS
        **({} if client else {"zipScore": {"exec": ["x125", "x125_share", "hi200_share", "cg_share", "avg_wage", "ba_share", "mgmt_share"], "owner": ["o100", "o100_share", "avg_wage", "married_share", "ba_share"]}}),
        "levels": levels, "statesGeo": f"{up}shared/geo/states.topo.json", "zipIndex": f"{up}shared/geo/zip_market.json",
        "radiusScript": f"{up}shared/radius.js?v={V}", "timing": False,
        "subcategoryLabel": "Owner profile", "subcategories": SUBS,
        "measures": measures(client),
        "rankBy": ["score", "x125", "x125_share", "mgmt_share", "o100", "o100_share", "married_share", "buyers"],   # one per question a client asks; every measure still shows in the detail panel
        "defaultRank": "score",
        "components": ["demand", "category", "comp"] if client else ["demand", "category"],
        "detailMeasures": ["x125", "x125_share", "hi200_share", "cg_share", "ba_share", "mgmt_share", "o100", "o100_share", "avg_wage", "married_share", "selfemp_share", "buyers", "buyer_jobs", "buyers_per1k"]
                          + (["est", "per1k", "under"] if client else []) + ["vets", "vet_share", "population", "households", "density"],
        "tableColumns": ["score", "population", "buyers"] + (["under"] if client else []),
        "methodology": methodology(client),
        "sources": SOURCES,
        "sourcesNote": "Candidates: Census ACS and IRS. Businesses: Census Business Patterns. Jobs: Census LODES." + (f" Territories: {client['client']}." if client else ""),
        "radius": True,
        "adResponse": AD_RESPONSE,
    }
    if client: cfg["compBasis"] = "per buyer business"
    if client:
        cl = client["competitors"]["label"]
        cfg["pointLayers"] = [{"key": "est", "label": f"Show {cl.lower()}", "unit": cl.lower(), "legend": f"{cl} (circle size = count)", "color": "#1f6f8b",
                               "zipNote": "Census counts establishments with paid employees."}]
    rc = radius_cfg(("Zip Code Radius Tool - Franchise Development" + (f": {client['client']}" if client else "")),
                    ("franchise-" + client["id"] if client else "franchise") + "-radius", depth, [{"label": title, "url": "./"}, {"label": "Home", "url": f"{up}analyzers/"}])
    return cfg, rc, title, depth


def write(folder, client):
    cfg, rc, title, depth = analyzer_cfg(client)
    os.makedirs(folder, exist_ok=True)
    open(os.path.join(folder, "index.html"), "w").write(page(cfg, title, depth))
    open(os.path.join(folder, "radius-config.js"), "w").write(
        "/* Zip Code Radius Tool settings for this analyzer (written by data-build/build_franchise_pages.py). */\n"
        "window.ADTAXI_RADIUS = " + json.dumps(rc, indent=1, ensure_ascii=False) + ";\n")
    print("wrote", os.path.relpath(folder, ROOT))


if __name__ == "__main__":
    write(os.path.join(ROOT, "franchise"), None)
    for p in sorted(glob.glob(os.path.join(HERE, "franchise", "*.json"))):
        c = json.load(open(p))
        write(os.path.join(ROOT, "franchise", c["id"]), c)
