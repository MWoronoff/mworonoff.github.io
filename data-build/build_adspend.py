"""Local ad spend estimates: what businesses in a category spend on advertising a year, for any trade area.

Method (top-down, the same approach Borrell uses):
  U.S. ad spend for a line of business = U.S. sales (Census Economic Census 2022) x the share of sales spent on
  advertising (or a published U.S. ad total). That total is spread over the line's U.S. establishments (Census County
  Business Patterns 2023, the same counts the analyzers already carry by ZIP), so each establishment carries the same
  average ad spend. A trade area's estimate = its establishments x that average.

Ad-to-sales shares, small-business figures first, since Adtaxi's clients are mostly local businesses:
  - ISED Canada, Financial Performance Data 2024 (small businesses): "advertising and promotion" share of revenue.
  - IRS Statistics of Income, tax year 2023: advertising deductions / business receipts (sole proprietors where shown,
    otherwise corporations), as tabulated by Christoph Olivier Consulting.
  - NADA Data 2025 for franchised new-car dealers (average advertising per dealership, x dealerships).
  - Home Furnishings Business, Retail Metrics: promotion runs about 6% of revenue for furniture retailers.

Next refinement: weight by employees instead of establishments (needs Census CBP/ZBP employment files).

Output: shared/adspend/<category>.json  {meta, lines: {id: {perEst, label, ...}}, zips: {zip: [count, ...]}}
Run from the repo root: python3 data-build/build_adspend.py
"""
import glob, json, os

B = 1e9
# U.S. sales by NAICS (Census Economic Census 2022; 523920/523930 from 2017) and CBP 2023 establishments
SALES = {"238160": 69.9 * B, "238210": 249.2 * B, "238220": 297.6 * B, "238320": 33.0 * B, "238330": 24.2 * B,
         "441120": 159.5 * B, "442110": 75.8 * B, "722511": 372.8 * B, "722513": 358.9 * B,
         "621111": 630.2 * B, "622110": 1300 * B, "446110": 323.0 * B, "621210": 160.3 * B,
         "621320": 20.1 * B, "446130": 13.0 * B, "621310": 15.9 * B, "621340": 42.8 * B,
         "621330": 23.3 * B, "621420": 30.6 * B, "621610": 114.2 * B, "623312": 38.9 * B,
         "541110": 356.0 * B, "541213": 7.3 * B, "523920": 245.5 * B, "523930": 40.1 * B,
         "522292": 109.1 * B, "522310": 17.1 * B, "522110": 591.1 * B, "522130": 95.5 * B,
         "531110": 162.3 * B, "531311": 69.6 * B}
EST = {"238160": 25519, "238210": 83342, "238220": 111207, "238320": 38280, "238330": 17989, "441120": 25147,
       "442110": 21964, "722511": 258626, "722513": 270088, "621111": 204617, "622110": 5777, "446110": 41792,
       "621210": 135665, "621320": 22501, "446130": 11719, "621310": 39913, "621340": 52058, "621330": 46513,
       "621420": 16815, "621610": 40762, "623312": 20884, "541110": 165491, "541213": 28762, "523920": 44443,
       "523930": 23359, "522292": 16591, "522310": 9792, "522110": 82989, "522130": 19605, "531110": 74459,
       "531311": 60818}
ISED = "ISED Canada small-business financial data 2024"
IRS_SP, IRS_C = "IRS Statistics of Income 2023, sole proprietors", "IRS Statistics of Income 2023, corporations"
# share of sales spent on advertising, by NAICS, with its source
RATIO = {"238160": (0.014, ISED), "238210": (0.010, ISED), "238220": (0.013, ISED), "238320": (0.014, ISED),
         "238330": (0.012, ISED), "441120": (0.009, ISED), "442110": (0.06, "Home Furnishings Business, Retail Metrics"),
         "722511": (0.019, ISED), "722513": (0.019, ISED), "621111": (0.0079, IRS_SP), "622110": (0.0069, IRS_C + " (health care)"),
         "446110": (0.0141, IRS_C + " (retail trade)"), "621210": (0.0118, IRS_SP), "621320": (0.012, ISED),
         "446130": (0.012, ISED), "621310": (0.023, ISED), "621340": (0.0057, IRS_C), "621330": (0.016, ISED),
         "621420": (0.016, ISED), "621610": (0.0069, IRS_C + " (health care)"), "623312": (0.0069, IRS_C + " (health care)"),
         "541110": (0.0187, IRS_SP), "541213": (0.018, ISED), "523920": (0.0135, IRS_C), "523930": (0.0135, IRS_C),
         "522292": (0.0125, IRS_SP), "522310": (0.0125, IRS_SP), "522110": (0.0115, IRS_C + " (finance and insurance)"),
         "522130": (0.0115, IRS_C + " (finance and insurance)"), "531110": (0.002, ISED), "531311": (0.010, ISED)}
NADA_NEW = 586246 * 16990   # NADA Data 2025: average dealership ad spend x franchised new-car dealerships


def line(label, naics=None, est_us=None, total=None, source=None):
    """Average yearly ad spend per establishment for a line made of one or more NAICS industries."""
    if total is None:
        total = sum(SALES[n] * RATIO[n][0] for n in naics)
        source = "; ".join(sorted(set(RATIO[n][1] for n in naics)))
    est_us = est_us or sum(EST[n] for n in naics)
    return {"label": label, "usTotal": round(total), "usEst": est_us, "source": source}


HOME = ["238160", "238210", "238220", "238320", "238330"]
CATS = {
    "home-services": {"dir": "home-services", "field": "est@{id}", "lines": {
        "any": line("Home service contractors", HOME), "hvac": line("HVAC and plumbing contractors", ["238220"]),
        "roof": line("Roofing contractors", ["238160"]), "plumb": line("Plumbing and HVAC contractors", ["238220"]),
        "elec": line("Electrical contractors", ["238210"]), "paint": line("Painting contractors", ["238320"]),
        "floor": line("Flooring contractors", ["238330"])}},
    "auto": {"dir": "auto", "field": "est@{id}", "lines": {
        "newcar": line("New-car dealers", est_us=21910, total=NADA_NEW, source="NADA Data 2025 (average dealership ad spend)"),
        "newtruck": line("New-car dealers", est_us=21910, total=NADA_NEW, source="NADA Data 2025 (average dealership ad spend)"),
        "usedcar": line("Used-car dealers", ["441120"]), "usedtruck": line("Used-car dealers", ["441120"])}},
    "furniture": {"dir": "furniture-analyzer", "field": "est", "lines": {"*": line("Furniture stores", ["442110"])}},
    "apartments": {"dir": "apartment-analyzer", "field": "est", "lines": {"*": line("Apartment owners and managers", ["531110", "531311"])}},
    "legal": {"dir": "legal", "field": "est", "lines": {"*": line("Law firms", ["541110"])}},
    "restaurants": {"dir": "restaurants", "field": "linest@{id}", "lines": {
        "qsr": line("Quick-service restaurants", ["722513"]), "fastcasual": line("Fast-casual restaurants", ["722513"]),
        "pizza": line("Pizza and delivery restaurants", ["722513"]), "full": line("Full-service restaurants", ["722511"]),
        "catering": line("Caterers", ["722513"])}},
    "healthcare": {"dir": "healthcare", "field": "est@{id}", "lines": {
        "primary": line("Physician offices", ["621111"]), "hospital": line("Hospitals", ["622110"]),
        "pharmacy": line("Pharmacies", ["446110"]), "dental": line("Dental offices", ["621210"]),
        "eye": line("Optometrists and optical stores", ["621320", "446130"]),
        "chiro": line("Chiropractors and therapists", ["621310", "621340"]),
        "behavioral": line("Behavioral health providers", ["621330", "621420"]),
        "senior": line("Home health and assisted living", ["621610", "623312"])}},
    "financial": {"dir": "financial", "field": "est@{id}", "lines": {
        "tax": line("Tax preparers", ["541213"]), "wealth": line("Investment advisors", ["523920", "523930"]),
        "retire": line("Investment advisors", ["523920", "523930"]), "invest": line("Investment advisors", ["523920", "523930"]),
        "purchase": line("Mortgage lenders and brokers", ["522292", "522310"]), "refi": line("Mortgage lenders and brokers", ["522292", "522310"]),
        "bank": line("Banks", ["522110"]), "cu": line("Credit unions", ["522130"])},
        "alias": {"invest": "wealth"}},
}


def main():
    os.makedirs("shared/adspend", exist_ok=True)
    for cat, c in CATS.items():
        ids = list(c["lines"].keys())
        fields = [(c.get("alias", {}).get(i, i)) for i in ids]
        zips = {}
        for f in sorted(glob.glob(c["dir"] + "/data/zip/dma/*.json")):
            for r in json.load(open(f))["rows"]:
                z = r["id"]
                if z in zips: continue
                v = r["v"]
                counts = [v.get(c["field"].format(id=i)) or 0 for i in fields]
                if any(counts): zips[z] = counts if len(set(counts)) > 1 else counts[0]
        # ZIP Business Patterns leaves some establishments out of ZIP detail, so the ZIPs' counts add up to less than
        # the U.S. count. Spread the U.S. total over the ZIP counts instead, so all ZIPs together add back to it.
        tot = {i: 0 for i in ids}
        for z, cnt in zips.items():
            for k, i in enumerate(ids): tot[i] += cnt[k] if isinstance(cnt, list) else cnt
        for i in ids:
            L = c["lines"][i]; L["zipEst"] = tot[i]; avg = L["usTotal"] / L["usEst"]
            # scale only where the ZIP counts plainly cover the same businesses (60-100% of the U.S. count);
            # otherwise (a different count source, or a narrow line like caterers) use the U.S. average as is
            cover = tot[i] / L["usEst"] if L["usEst"] else 0
            L["perEst"] = round(L["usTotal"] / tot[i]) if 0.6 <= cover <= 1 else round(avg)
        out = {"meta": {"built": "2026-12-04", "method": "U.S. ad spend for each line (sales x ad-to-sales share, or a published total) spread evenly over its U.S. establishments; trade area = its establishments x that average. Establishments: Census County Business Patterns 2023. Sales: Census Economic Census 2022.",
                        "ids": ids}, "lines": c["lines"], "zips": zips}
        json.dump(out, open("shared/adspend/%s.json" % cat, "w"), separators=(",", ":"))
        print(cat, len(zips), "ZIPs", {i: (tot[i], c["lines"][i]["perEst"]) for i in ids}, os.path.getsize("shared/adspend/%s.json" % cat) // 1024, "KB")


if __name__ == "__main__":
    main()
