"""State-only context measures (Dec 2026).

Free, official figures that are published only for whole states, shown on each analyzer's State level next to
the scores. They are context: no score uses them.

  python3 data-build/build_state_extra.py            # add the figures to every analyzer's data/state.json
  python3 data-build/build_state_extra.py --pages    # also (re)write the measures, sources and notes in the pages

Each analyzer build calls patch(OUT) right after writing state.json, so a rebuild keeps the figures.
Inputs: data-build/sources/state_extra/ (see the README there for sources, periods and line numbers).
"""
import csv, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "sources", "state_extra")
ROOT = os.path.dirname(HERE)

ABBR = {"01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT", "10": "DE", "11": "DC", "12": "FL",
        "13": "GA", "15": "HI", "16": "ID", "17": "IL", "18": "IN", "19": "IA", "20": "KS", "21": "KY", "22": "LA", "23": "ME",
        "24": "MD", "25": "MA", "26": "MI", "27": "MN", "28": "MS", "29": "MO", "30": "MT", "31": "NE", "32": "NV", "33": "NH",
        "34": "NJ", "35": "NM", "36": "NY", "37": "NC", "38": "ND", "39": "OH", "40": "OK", "41": "OR", "42": "PA", "44": "RI",
        "45": "SC", "46": "SD", "47": "TN", "48": "TX", "49": "UT", "50": "VT", "51": "VA", "53": "WA", "54": "WV", "55": "WI", "56": "WY"}
FIPS = {v: k for k, v in ABBR.items()}

# Category spending (BEA consumer spending by state, 2025, dollars per person) for each analyzer
SPEND = {
    "auto": ("vehicles_pc", "Vehicle spending per person", "new and net used motor vehicles"),
    "furniture-analyzer": ("furn_pc", "Furniture spending per person", "furniture, furnishings and floor coverings"),
    "restaurants": ("meals_pc", "Restaurant spending per person", "purchased meals and beverages"),
    "travel": ("lodging_pc", "Lodging spending per person", "hotels and other accommodations (spending in the state, by residents and visitors)"),
    "healthcare": ("health_pc", "Health spending per person", "health care: medical products, outpatient services, hospitals and nursing homes"),
    "financial": ("finance_pc", "Financial services spending per person", "financial services and insurance"),
    "legal": ("legal_pc", "Legal services spending per person", "legal services"),
    "higher-ed": ("higher_ed_pc", "Higher education spending per person", "college and university tuition and fees paid by households"),
    "home-services": ("household_maint_pc", "Home maintenance spending per person", "household maintenance services (cleaning, repairs, lawn and garden, pest control and the like)"),
    "apartment-analyzer": ("rent_pc", "Rent spending per person", "rent paid by tenants"),
    "ecommerce": ("goods_pc", "Spending on goods per person", "all goods (durable and nondurable)"),
    "franchise": ("pce_pc", "Consumer spending per person", "all consumer goods and services"),
}
MOVES = {"home-services", "furniture-analyzer", "apartment-analyzer", "financial"}
BIZAPPS = {"franchise", "financial", "legal"}
ANALYZERS = list(SPEND)

SOURCES = {
    "bea": {"label": "BEA Personal Consumption Expenditures by State, 2025 (state spending by category)", "url": "https://www.bea.gov/data/consumer-spending/state"},
    "pi": {"label": "BEA State Personal Income, 2024–2025 (income growth)", "url": "https://www.bea.gov/data/income-saving/personal-income-by-state"},
    "irs": {"label": "IRS Statistics of Income state-to-state migration, tax years 2023–2024", "url": "https://www.irs.gov/statistics/soi-tax-stats-migration-data"},
    "bfs": {"label": "Census Business Formation Statistics, Dec 2025–Nov 2026 (new business applications)", "url": "https://www.census.gov/econ/bfs/index.html"},
    "afdc": {"label": "U.S. Dept. of Energy, Alternative Fuels Data Center: 2025 vehicle registrations by state", "url": "https://afdc.energy.gov/vehicle-registration"},
    "fr": {"label": "State franchise registration and filing laws (13 registration states)", "url": "https://www.ftc.gov/business-guidance/resources/franchise-rule-compliance-guide"},
}


def rd(name):
    with open(os.path.join(SRC, name), newline="") as f:
        return list(csv.DictReader(f))


def load():
    """Raw state figures keyed by 2-digit state FIPS."""
    d = {f: {} for f in ABBR}
    for r in rd("bea_pce_2025_per_person.csv"):
        d[r["fips"]].update({k: float(v) for k, v in r.items() if k.endswith("_pc")})
    for r in rd("bea_personal_income_2025.csv"):
        d[r["fips"]]["pi_growth"] = float(r["pi_2025"]) / float(r["pi_2024"]) - 1
    for r in rd("irs_migration_2324.csv"):
        d[r["statefips"]]["mig_in"], d[r["statefips"]]["mig_out"] = int(r["in_people"]), int(r["out_people"])
    for r in rd("bfs_state_12mo.csv"):
        d[FIPS[r["st"]]]["bizapps"] = int(r["ba_high_propensity"])
    names = {}
    for r in rd("afdc_registrations_2025.csv"):
        tot = sum(int(v) for k, v in r.items() if k != "State")
        names[r["State"]] = (int(r["EV"]) / tot, int(r["HEV"]) / tot)
    rules = {r["st"]: r["rule"] for r in rd("franchise_state_rules.csv")}
    return d, names, rules


def values(folder, row, raw, evs, rules):
    """The x_ fields for one state row (row = {'id','name','v'})."""
    f = row["id"]; x = raw.get(f)
    if x is None:
        return {}
    pop = row["v"].get("population")
    out = {"x_spend_pc": round(x[SPEND[folder][0]]), "x_pi_growth": round(x["pi_growth"], 4)}
    if folder in MOVES and pop:
        out["x_netmove"] = round((x["mig_in"] - x["mig_out"]) / pop * 1000, 1)
    if folder in BIZAPPS and pop:
        out["x_bizapps"] = round(x["bizapps"] / pop * 10000, 1)
    if folder == "auto" and row["name"] in evs:
        out["x_ev_share"], out["x_hev_share"] = round(evs[row["name"]][0], 4), round(evs[row["name"]][1], 4)
    if folder == "franchise":
        out["x_fr_rule"] = rules.get(ABBR[f], "No")
    return out


def patch(out_dir):
    """Add the state-only figures to <analyzer>/data/state.json (safe to run twice)."""
    folder = os.path.basename(os.path.dirname(os.path.abspath(out_dir)))
    if folder not in SPEND:
        return
    p = os.path.join(out_dir, "state.json")
    d = json.load(open(p))
    raw, evs, rules = load()
    for r in d["rows"]:
        for k in [k for k in r["v"] if k.startswith("x_")]:
            del r["v"][k]
        r["v"].update(values(folder, r, raw, evs, rules))
    d.setdefault("meta", {})["stateExtra"] = "BEA spending 2025; BEA income 2024-2025; IRS migration 2023-2024; Census BFS Dec 2025-Nov 2026; AFDC 2025"
    json.dump(d, open(p, "w"), separators=(",", ":"))


NOTE = "State figure only; not part of the score."


def measures(folder):
    key, label, what = SPEND[folder]
    ms = [{"key": "x_spend_pc", "label": label, "format": "money", "short": label.replace(" per person", "") + "/person",
           "help": f"What residents spent in 2025 on {what}, divided by the state's population (BEA consumer spending by state). {NOTE}",
           "levels": ["state"], "stateOnly": True},
          {"key": "x_pi_growth", "label": "Personal income growth, 2024–2025", "format": "pct", "short": "Income growth",
           "help": f"Change in total personal income from 2024 to 2025: wages, business income, investment income and benefits (BEA). {NOTE}",
           "levels": ["state"], "stateOnly": True}]
    if folder in MOVES:
        ms.append({"key": "x_netmove", "label": "Net move-ins per 1,000 residents", "format": "dec1", "short": "Net move-ins/1K",
                   "help": f"People who moved in from other states minus people who moved out, tax years 2023–2024 (IRS), per 1,000 residents. Below zero means more left than arrived. New arrivals furnish, repair and set up homes and accounts. {NOTE}",
                   "levels": ["state"], "stateOnly": True})
    if folder in BIZAPPS:
        ms.append({"key": "x_bizapps", "label": "New business applications per 10,000 residents", "format": "dec1", "short": "New biz apps/10K",
                   "help": f"Applications for a new employer ID (EIN) in the past 12 months (Dec 2025–Nov 2026) that are likely to become businesses with payroll, per 10,000 residents (Census Business Formation Statistics, not seasonally adjusted). {NOTE}",
                   "levels": ["state"], "stateOnly": True})
    if folder == "auto":
        ms += [{"key": "x_ev_share", "label": "Electric share of registered vehicles", "format": "pct", "short": "EV share",
                "help": f"Battery-electric cars and light trucks as a share of all light-duty vehicles registered in the state, 2025 (U.S. Dept. of Energy). {NOTE}", "levels": ["state"], "stateOnly": True},
               {"key": "x_hev_share", "label": "Hybrid share of registered vehicles", "format": "pct", "short": "Hybrid share",
                "help": f"Hybrids (not plug-in) as a share of all light-duty vehicles registered in the state, 2025 (U.S. Dept. of Energy). {NOTE}", "levels": ["state"], "stateOnly": True}]
    if folder == "franchise":
        ms.append({"key": "x_fr_rule", "label": "State franchise sales rule", "format": "text", "short": "Franchise rule",
                   "help": "Registration: the franchisor must register its Franchise Disclosure Document with the state before selling there, which adds time and cost. Filing: a simpler state filing is required. No: the federal FTC rule only. Not part of the score.",
                   "levels": ["state"], "stateOnly": True})
    return ms


def method(folder):
    names = [m["label"] for m in measures(folder)]
    return {"title": "State figures (shown, not scored)",
            "body": ["On the State level the list also shows figures that government agencies publish only for whole states: " + "; ".join(names) + ".",
                     "They give context for a state's score; they are not part of any score, and they are not split down to DMAs, metros, counties or ZIPs, because the sources don't measure those areas.",
                     "Dollars and rates are per person or per resident so large and small states compare fairly. Each figure's source and period is in its help text and under Sources."]}


def page_sources(folder):
    keys = ["bea", "pi"] + (["irs"] if folder in MOVES else []) + (["bfs"] if folder in BIZAPPS else []) + \
           (["afdc"] if folder == "auto" else []) + (["fr"] if folder == "franchise" else [])
    return [SOURCES[k] for k in keys]


def pages():
    for folder in ANALYZERS:
        p = os.path.join(ROOT, folder, "index.html")
        s = open(p, encoding="utf8").read()
        i = s.index("AdtaxiAnalyzer.start(") + len("AdtaxiAnalyzer.start(")
        j = s.index("\n});", i) + 2
        cfg = json.loads(s[i:j])
        new = measures(folder); keys = [m["key"] for m in new]
        cfg["measures"] = [m for m in cfg["measures"] if not m["key"].startswith("x_")] + new
        cfg["detailMeasures"] = keys + [k for k in cfg.get("detailMeasures", []) if not k.startswith("x_")]   # first in a state's details
        tc = [k for k in cfg.get("tableColumns", []) if not k.startswith("x_")]
        cfg["tableColumns"] = tc + ["x_spend_pc"] if cfg.get("tableColumns") else cfg.get("tableColumns")
        cfg["methodology"] = [m for m in cfg.get("methodology", []) if m.get("title") != "State figures (shown, not scored)"] + [method(folder)]
        labels = {x["label"] for x in SOURCES.values()}
        cfg["sources"] = [x for x in cfg.get("sources", []) if x.get("label") not in labels] + page_sources(folder)
        note = cfg.get("sourcesNote", "")
        tag = " State-only figures:"
        if tag in note:
            note = note[:note.index(tag)]
        extra = {"bea": "consumer spending and income growth, BEA", "irs": "moves between states, IRS", "bfs": "new business applications, Census",
                 "afdc": "EV and hybrid registrations, Dept. of Energy", "fr": "franchise rules, state law"}
        parts = ["consumer spending and income growth, BEA"] + [extra[k] for k in ("irs", "bfs", "afdc", "fr")
                 if (k == "irs" and folder in MOVES) or (k == "bfs" and folder in BIZAPPS) or (k == "afdc" and folder == "auto") or (k == "fr" and folder == "franchise")]
        cfg["sourcesNote"] = note.rstrip() + tag + " " + "; ".join(parts) + "."
        s = s[:i] + json.dumps(cfg, indent=1, ensure_ascii=False) + s[j:]
        open(p, "w", encoding="utf8").write(s)
        print("page", folder, len(new), "measures")


if __name__ == "__main__":
    for folder in ANALYZERS:
        patch(os.path.join(ROOT, folder, "data"))
        print("data", folder)
    if "--pages" in sys.argv:
        pages()
