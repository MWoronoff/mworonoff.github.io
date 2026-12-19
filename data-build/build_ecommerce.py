"""Builds the Ecommerce Market Analyzer data (Market Potential Scores) into ecommerce/data/.

Shows online retailers where their likely customers are: online-first shoppers (any category) and six product lines.
Runs offline from files already in this repo (no downloads):
  - shared/audience/zip_audience*.json: Census ACS 2020-2024 by ZIP (households, ages, income, children, owners)
  - data-build/master/zip_acs.csv.gz: Census ACS B28002, households with a broadband internet subscription
  - data-build/master/zip_deluxe.csv.gz: land area by ZIP (square miles), for households per square mile
  - data-build/sources/easi_ecommerce_spend_dma.csv / _metro.csv: EASI 2025 household spending on seven categories
    often bought online: apparel and services, furniture, pets, sports and exercise equipment, computers, cosmetics,
    and stereos and speakers
Customer profiles (which Census measures drive Consumer Demand): 2026 AudienceSCAN Online First Shoppers for every line,
blended with each line's 2026 Scarborough USA+ buyer profile (60% online-first, 40% category buyers). See SUBCATS.

An online seller's competitors aren't local, so the score has no local-competition part. Online Readiness takes its
place: the share of households with a broadband internet subscription (higher scores higher).

  python3 data-build/build_ecommerce.py
"""
import datetime, json, os, re, sys
import numpy as np
import pandas as pd
from build_healthcare import pct, combine
from county_level import county_frame, county_mask, county_checks, county_flag, county_names, mark_unranked, COUNTY_PARTS, state_frame, state_mask, state_checks, state_zips, STATE_NAMES, state_pieces, piece_name, piece_rows, piece_mask

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GEO = os.path.join(HERE, "geo")
MASTER = os.path.join(HERE, "master")
OUT = os.path.join(ROOT, "ecommerce", "data")
MIN_POP = 500

# Market Potential Score. "comp" is Online Readiness here (broadband share, higher is better); the key is kept so the
# shared engine shows it as the fourth part.
WEIGHTS = {"demand": 0.45, "category": 0.25, "spend": 0.15, "comp": 0.15}
ZIP_PARTS = ("demand", "spend")      # ZIPs: Demand and Spending Power, the same as every analyzer
PALM_SPRINGS, RIVERSIDE_METRO = "804", "40140"

# AudienceSCAN 2026, Online First Shoppers (12.6% of U.S. adults) vs. all U.S. adults:
#   urban +18%, ages 25-44 +15%, no children and none planned +16%, renters +12%, income $150K+ +12%; gender about even
ONLINE = {"density": 1.5, "a2544_share": 1.5, "nokids_share": 1.5, "rent_share": 1, "inc150_share": 1}
ONLINE_SHARE = 0.6   # product lines: 60% online-first profile, 40% the line's buyer profile
# Scarborough USA+ 2026 buyer profiles (index vs. all adults; only differences of about 10 points or more are used):
#   Sports equipment bought: men 130, ages 35-44 138 / 45-54 117, parents 157, $250K+ 182 / $100-250K 139, owners 115
#   Other consumer electronics bought: men 119, $250K+ 142 / $100-250K 123, ages 25-54 105-108
#   Women's shoes bought (apparel): women 152, parents 123, ages 35-54 109-110
#   Pet supply store shopped: ages 35-64 107-113, parents 111, women 106, owners 106, apartment 79
#   Furniture bought: $250K+ 139 / $100-250K 118, ages 18-34 112-116, parents 116, under $35K 68
#   Skincare products bought online, past 6 months: women 136, ages 35-44 121 / 45-54 115, parents 118, $100-250K 119 / $250K+ 114
CATEGORY = {
    "apparel":     {"female_share": 1.5, "kids_share": 1, "a3554_share": 0.5},
    "home":        {"inc150_share": 1.5, "a1834_share": 1, "kids_share": 1},
    "pets":        {"a3554_share": 1, "kids_share": 0.5, "own_share": 0.5, "female_share": 0.5},
    "sports":      {"kids_share": 1.5, "inc150_share": 1.5, "male_share": 1, "a3554_share": 1, "own_share": 1},
    "electronics": {"male_share": 1, "inc150_share": 1.5, "a2544_share": 0.5},
    "beauty":      {"female_share": 1.5, "a3554_share": 1, "kids_share": 1, "inc150_share": 0.5},
}


def blend(cat):
    """Integer weights (each measure's count out of about 20), so the page's ZIP re-ranking can list them as repeats."""
    if not cat: return {k: int(round(w * 2)) for k, w in ONLINE.items()}
    on, ca = sum(ONLINE.values()), sum(cat.values())
    w = {}
    for k, v in ONLINE.items(): w[k] = w.get(k, 0) + v / on * ONLINE_SHARE
    for k, v in cat.items(): w[k] = w.get(k, 0) + v / ca * (1 - ONLINE_SHARE)
    return {k: int(round(v * 20)) for k, v in w.items() if round(v * 20) > 0}


SUBCATS = [
    {"id": "any", "label": "Online-first shoppers (any category)", "easi": ["apparel", "furniture", "pets", "sports", "computers", "beauty", "audio"], "demand": blend(None)},
    {"id": "apparel", "label": "Apparel and shoes", "easi": ["apparel"], "demand": blend(CATEGORY["apparel"])},
    {"id": "home", "label": "Home and furniture", "easi": ["furniture"], "demand": blend(CATEGORY["home"])},
    {"id": "pets", "label": "Pet supplies", "easi": ["pets"], "demand": blend(CATEGORY["pets"])},
    {"id": "sports", "label": "Sporting goods", "easi": ["sports"], "demand": blend(CATEGORY["sports"])},
    {"id": "electronics", "label": "Electronics and computers", "easi": ["computers", "audio"], "demand": blend(CATEGORY["electronics"])},
    {"id": "beauty", "label": "Beauty and personal care", "easi": ["beauty"], "demand": blend(CATEGORY["beauty"])},
]
DEMAND_LABELS = {"density": "Households per square mile", "a2544_share": "Share of adults 25-44",
                 "nokids_share": "Share of households without children", "rent_share": "Renter share",
                 "inc150_share": "Share of households earning $150K+", "kids_share": "Share of households with children",
                 "own_share": "Homeowner share", "female_share": "Women's share of adults", "male_share": "Men's share of adults",
                 "a3554_share": "Share of adults 35-54", "a1834_share": "Share of adults 18-34"}
COUNTS = ["population", "households", "adults", "owners", "renters", "hh_kids", "a25_44", "inc75", "inc150", "bband", "women", "men"]
RATE_PARTS = {"own_share": ("owners", "hh_tot"), "rent_share": ("renters", "hh_tot"), "kids_share": ("hh_kids", "hh_tot"),
              "nokids_share": ("hh_nokids", "hh_tot"), "a2544_share": ("a25_44", "adults18"),
              "female_share": ("women", "adults18"), "male_share": ("men", "adults18"), "a3554_share": ("a35_54", "adults18"),
              "a1834_share": ("a18_34", "adults18"),
              "inc75_share": ("inc75", "inc_tot"), "inc150_share": ("inc150", "inc_tot"), "bband_share": ("bband", "bb_tot")}
RATES = list(RATE_PARTS)


def log(*a): print(*a, flush=True)


def self_test():
    s = pct(pd.Series([10, 20, 30, 40, np.nan]))
    assert list(s[:4]) == [25.0, 50.0, 75.0, 100.0] and np.isnan(s[4]), s
    c = combine([pd.Series([100.0, np.nan]), pd.Series([0.0, 50.0])], [0.45, 0.25])
    assert abs(c[0] - 45 / 0.70) < 1e-9 and c[1] == 50.0, c
    assert abs(sum(WEIGHTS.values()) - 1) < 1e-9, WEIGHTS
    return "percentile and weighted-average hand checks reproduce exactly"


def load_audience(name, cols):
    d = pd.DataFrame(json.load(open(os.path.join(ROOT, "shared", "audience", name)))["cols"])
    miss = [c for c in cols if c not in d.columns]
    if miss: sys.exit(f"shared/audience/{name} is missing {miss}")
    return d[["zip"] + cols]


def main():
    rep = [("Formula tests", "PASS", self_test())]
    built = datetime.date.today().isoformat()

    z = pd.read_csv(os.path.join(GEO, "zip_geo.csv"), dtype={"zip": str, "county_fips": str, "cbsa_code": str, "dma_code": str})
    z["cbsa_code"] = z.cbsa_code.fillna(""); z["dma_code"] = z.dma_code.fillna("0")
    met_list = pd.read_csv(os.path.join(GEO, "metro_list.csv"), dtype={"cbsa_code": str})
    metros = set(met_list[met_list.cbsa_type == "Metro"].cbsa_code)
    dma_list = pd.read_csv(os.path.join(GEO, "dma_list.csv"), dtype={"dma_code": str})
    dma_list = dma_list[dma_list.dma_code != "0"]

    aud = json.load(open(os.path.join(ROOT, "shared", "audience", "zip_audience.json")))
    main_cols = ["adults18", "hh_kids", "hh_tot", "inc_tot", "inc_75_100", "inc_100_150", "inc_150_200", "inc_200p", "own_tot",
                 "m18_24", "m25_34", "m35_44", "m45_54", "m55p", "f18_24", "f25_34", "f35_44", "f45_54", "f55p"]
    acs = load_audience("zip_audience.json", main_cols)
    acs["inc75"] = acs[["inc_75_100", "inc_100_150", "inc_150_200", "inc_200p"]].sum(axis=1, min_count=4)
    acs["inc150"] = acs[["inc_150_200", "inc_200p"]].sum(axis=1, min_count=2)
    acs["a25_44"] = acs[["m25_34", "m35_44", "f25_34", "f35_44"]].sum(axis=1, min_count=4)
    acs["a35_54"] = acs[["m35_44", "m45_54", "f35_44", "f45_54"]].sum(axis=1, min_count=4)
    acs["a18_34"] = acs[["m18_24", "m25_34", "f18_24", "f25_34"]].sum(axis=1, min_count=4)
    acs["men"] = acs[["m18_24", "m25_34", "m35_44", "m45_54", "m55p"]].sum(axis=1, min_count=5)
    acs["women"] = acs[["f18_24", "f25_34", "f35_44", "f45_54", "f55p"]].sum(axis=1, min_count=5)
    acs = acs.rename(columns={"own_tot": "owners"})
    acs["renters"] = (acs.hh_tot - acs.owners).clip(lower=0)
    acs["hh_nokids"] = (acs.hh_tot - acs.hh_kids).clip(lower=0)
    z = z.merge(acs[["zip", "adults18", "hh_kids", "hh_nokids", "hh_tot", "inc_tot", "inc75", "inc150", "owners", "renters", "a25_44", "a35_54", "a18_34", "men", "women"]], on="zip", how="left")
    bb = pd.read_csv(os.path.join(MASTER, "zip_acs.csv.gz"), dtype={"zip": str}, usecols=["zip", "B28002_E001", "B28002_E004"])
    bb = bb.drop_duplicates("zip").set_index("zip")
    z["bb_tot"] = z.zip.map(pd.to_numeric(bb.B28002_E001, errors="coerce"))
    z["bband"] = z.zip.map(pd.to_numeric(bb.B28002_E004, errors="coerce"))
    cov = z.population.where(z.bb_tot.notna()).sum() / z.population.sum()   # PO-box and business ZIPs have no Census ZCTA
    rep.append(("Broadband matched (Census ACS B28002)", "PASS" if cov > 0.97 else "FAIL", f"{cov:.1%} of population ({z.bb_tot.notna().mean():.1%} of ZIPs; PO-box and business ZIPs have no Census data)"))
    land = pd.read_csv(os.path.join(MASTER, "zip_deluxe.csv.gz"), dtype={"zip": str}, usecols=["zip", "dlx_landarea"])
    z["land"] = z.zip.map(land.drop_duplicates("zip").set_index("zip").dlx_landarea.astype(float))
    rep.append(("Land area matched (Deluxe, square miles)", "PASS" if z.land.notna().mean() > 0.9 else "FAIL", f"{z.land.notna().mean():.1%} of ZIPs"))

    SUM_COLS = ["population", "households", "adults18", "owners", "renters", "hh_kids", "hh_nokids", "hh_tot", "inc_tot", "inc75", "inc150",
                "a25_44", "a35_54", "a18_34", "men", "women", "bband", "bb_tot"]

    def agg(g):
        r = {c: g[c].sum(min_count=1) for c in SUM_COLS}
        lnd = g.land.where(g.land > 0).sum()
        r["density"] = g.households.where(g.land > 0, 0).sum() / lnd if lnd > 0 else np.nan
        for k, (n, d) in RATE_PARTS.items():
            den = r[d]; r[k] = r[n] / den if den and den > 0 else np.nan
        r["adults"] = r.pop("adults18")
        return r

    def frame(groups):
        return pd.DataFrame.from_dict({k: agg(g) for k, g in groups}, orient="index")

    def score(df, parts=tuple(WEIGHTS), mask=None):
        if mask is None: mask = pd.Series(True, index=df.index)
        P = lambda s: pct(s.where(mask))
        spend = P(df.inc75_share)
        dem_pct = {k: P(df[k]) for k in DEMAND_LABELS if k in df.columns}
        for s in SUBCATS:
            i = s["id"]
            ks = [k for k in s["demand"] if k in dem_pct and df[k].notna().any()]
            df[f"demand@{i}"] = combine([dem_pct[k] for k in ks], [s["demand"][k] for k in ks]) if ks else np.nan
            if "category" in parts and f"easi_hh@{i}" in df.columns:
                df[f"category@{i}"] = combine([P(df[f"easi_hh@{i}"]), P(df[f"easi_total@{i}"])], [0.5, 0.5])
            else:
                df[f"category@{i}"] = np.nan
            df[f"spend@{i}"] = spend
            df[f"comp@{i}"] = P(df.bband_share) if "comp" in parts else np.nan
            cols = [df[f"{c}@{i}"] for c in parts]
            full = pd.concat(cols, axis=1).notna().all(axis=1)
            df[f"score@{i}"] = combine(cols, [WEIGHTS[c] for c in parts]).where(full & mask).round(3)
            for c in WEIGHTS: df[f"{c}@{i}"] = pd.to_numeric(df[f"{c}@{i}"], errors="coerce").round(2)
        return df

    # EASI spending. Totals = per-household spending x this site's households (same boundaries as everything else).
    src = os.path.join(HERE, "sources")
    sd = pd.read_csv(os.path.join(src, "easi_ecommerce_spend_dma.csv"))
    xw = pd.read_csv(os.path.join(src, "easi_dma_crosswalk.csv"), dtype={"dma_code": str})
    sd = sd.merge(xw[["easi_market", "dma_code"]], left_on="market", right_on="easi_market", how="left")
    if sd.dma_code.isna().any(): sys.exit("easi_dma_crosswalk.csv is missing EASI DMAs: " + ", ".join(sd[sd.dma_code.isna()].market))
    sm = pd.read_csv(os.path.join(src, "easi_ecommerce_spend_metro.csv"))
    em = pd.read_csv(os.path.join(src, "easi_metro_2025.csv"), dtype={"cbsa_code": str})
    key = lambda t: re.sub(r"[^a-z0-9]", "", str(t).lower())
    sm["cbsa_code"] = sm.market.map(key).map(dict(zip(em.metro.map(key), em.cbsa_code)))
    rep.append(("EASI metros matched to metro codes", "PASS" if sm.cbsa_code.notna().mean() > 0.97 else "FAIL", f"{int(sm.cbsa_code.notna().sum())} of {len(sm)}"))
    CATS = SUBCATS[0]["easi"]
    per = {}
    for lvl, d_, idx in (("dma", sd, "dma_code"), ("metro", sm.dropna(subset=["cbsa_code"]), "cbsa_code")):
        d_ = d_.set_index(idx)
        per[lvl] = pd.DataFrame({s["id"]: sum(d_[f"{e}_per_hh"] for e in s["easi"]) for s in SUBCATS})
        for e in CATS: per[lvl][e] = d_[f"{e}_per_hh"]
    us_hh = {s["id"]: sum(sd[f"{e}_total"].sum() for e in s["easi"]) / sd.households.sum() for s in SUBCATS}
    us_cat = {e: sd[f"{e}_total"].sum() / sd.households.sum() for e in CATS}
    if PALM_SPRINGS not in per["dma"].index and RIVERSIDE_METRO in per["metro"].index:
        per["dma"].loc[PALM_SPRINGS] = per["metro"].loc[RIVERSIDE_METRO]
        rep.append(("EASI spending: Palm Springs", "INFO", "EASI includes Palm Springs in Los Angeles; the provisional Palm Springs DMA uses the Riverside–San Bernardino metro's per-household spending"))
    rep.append(("EASI U.S. spending per household", "INFO", f"Seven online categories ${us_hh['any']:,.2f}: " + "; ".join(f"{e} ${v:,.2f}" for e, v in us_cat.items())))

    def add_easi(df, lvl, label):
        p = per[lvl]
        for s in SUBCATS:
            i = s["id"]
            df[f"easi_hh@{i}"] = df.index.map(p[i]).astype(float)
            df[f"easi_total@{i}"] = df[f"easi_hh@{i}"] * df.households
            df[f"easi_idx@{i}"] = (df[f"easi_hh@{i}"] / us_hh[i] * 100).round(0)
        for e in CATS: df[f"easi_{e}"] = df.index.map(p[e]).astype(float)
        miss = [str(i) for i in df.index if df.at[i, "easi_hh@any"] != df.at[i, "easi_hh@any"]]
        rep.append((f"EASI spending matched to {label}", "PASS" if not miss else "FAIL", f"{len(df) - len(miss)} of {len(df)}" + (f"; missing {miss[:8]}" if miss else "")))

    zd = z[z.dma_code != "0"]
    dma = frame(zd.groupby("dma_code")); add_easi(dma, "dma", "DMAs"); dma = score(dma)
    zm = z[z.cbsa_code.isin(metros)]
    met = frame(zm.groupby("cbsa_code")); add_easi(met, "metro", "metros"); met = score(met)
    cty = county_frame(z, frame); cty = score(cty, parts=COUNTY_PARTS, mask=county_mask(cty))
    stt = state_frame(z, frame); stt = score(stt, parts=COUNTY_PARTS, mask=state_mask(stt))
    us = frame([("us", z)])
    for s in SUBCATS:
        i = s["id"]; us[f"easi_hh@{i}"] = us_hh[i]; us[f"easi_total@{i}"] = us_hh[i] * us.households; us[f"easi_idx@{i}"] = 100.0
    for e in CATS: us[f"easi_{e}"] = us_cat[e]
    tot = sd[[f"{e}_total" for e in CATS]].sum().sum()
    r_ = dma["easi_total@any"].sum() / tot
    rep.append(("EASI online-category total, DMAs vs. EASI's own total", "PASS" if 0.95 <= r_ <= 1.05 else "FAIL", f"{r_:.1%} of EASI's ${tot / 1e9:,.1f}B"))

    # ---------------- Checks ----------------
    for name, df in (("DMA", dma), ("Metro", met)):
        sc = df[[f"score@{s['id']}" for s in SUBCATS]]
        bad = int(((sc < 0) | (sc > 100)).sum().sum())
        rep.append((f"{name} scores within 0–100", "PASS" if bad == 0 else "FAIL", f"{bad} out of range; {int(sc.notna().sum().sum()):,} scores computed, {int(sc.isna().sum().sum()):,} not computed (missing input)"))
    rep.append(("Consumer Demand weights (out of about 20)", "INFO", "; ".join(f"{x['id']}: " + ", ".join(f"{k} {v}" for k, v in x["demand"].items()) for x in SUBCATS)))
    cor = dma[[f"score@{x['id']}" for x in SUBCATS]].rank().corr()
    rep.append(("Lines rank DMAs differently (rank correlation with any category)", "INFO", "; ".join(f"{x['id']} {cor.loc['score@any', 'score@' + x['id']]:.2f}" for x in SUBCATS[1:])))
    for k, lo, hi in (("female_share", .49, .53), ("own_share", .58, .72), ("kids_share", .22, .36), ("inc150_share", .12, .30), ("bband_share", .80, .95), ("a2544_share", .30, .40)):
        v_ = us[k].iloc[0]
        rep.append((f"U.S. {k.replace('_', ' ')}", "PASS" if lo <= v_ <= hi else "FAIL", f"{v_:.1%} (expected {lo:.0%}–{hi:.0%})"))
    corr = dma[["easi_hh@any", "inc150_share"]].corr().iloc[0, 1]
    rep.append(("EASI online-category spending vs. $150K+ share across DMAs", "INFO", f"correlation {corr:.2f}"))
    county_checks(rep, cty, [x["id"] for x in SUBCATS])
    state_checks(rep, stt, [x["id"] for x in SUBCATS])

    failed = [r for r in rep if r[1] == "FAIL"]
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "ecommerce_report.md"), "w") as f:
        f.write(f"# Ecommerce data check report\n\nBuilt {built}. Result: **{'FAILED' if failed else 'PASSED'}**\n\n| Check | Result | Detail |\n| --- | --- | --- |\n")
        for r in rep: f.write(f"| {r[0]} | {r[1]} | {r[2]} |\n")
    for r in rep: log(f"[{r[1]}] {r[0]}: {r[2]}")
    if failed: sys.exit("A check failed; the Ecommerce data was not updated. See ecommerce/data/ecommerce_report.md.")

    # ---------------- Write ----------------
    keep = COUNTS + RATES + ["density"] + [f"easi_{e}" for e in CATS]
    per_sub = ["score", "demand", "category", "spend", "comp", "easi_hh", "easi_total", "easi_idx"]
    SCORE_KEYS = ("score", "demand", "category", "spend", "comp")
    INTS = COUNTS
    SUB_INTS = ("easi_total", "easi_idx")

    def clean(v):
        if v is None: return None
        if isinstance(v, str): return v
        if isinstance(v, (float, np.floating)):
            if not np.isfinite(v): return None
            v = float(v)
            return round(v, 3) if abs(v) < 1 else round(v, 2) if abs(v) < 100 else round(v)
        if isinstance(v, np.integer): return int(v)
        return v

    def rows(df, names, flags_fn=None):
        out = []
        for idx, r in df.iterrows():
            v = {}
            for c in keep:
                if c in df.columns:
                    x = clean(r[c]); v[c] = int(round(x)) if c in INTS and x is not None else x
            for s in SUBCATS:
                for p in per_sub:
                    k = f"{p}@{s['id']}"
                    if k in df.columns:
                        x = clean(r[k])
                        v[k] = (round(x, 3 if p == "score" else 2) if p in SCORE_KEYS else int(round(x))) if (p in SCORE_KEYS or p in SUB_INTS) and x is not None else x
            v = {k: x for k, x in v.items() if x is not None}
            out.append({"id": str(idx), "name": names(idx), "v": v, "f": flags_fn(idx, r) if flags_fn else []})
        return out

    dname = dma_list.set_index("dma_code").dma_name
    tidy = lambda n: re.sub(r"(, )([A-Za-z]{2})\b", lambda m: m.group(1) + m.group(2).upper(), str(n).title())
    mname = met_list.set_index("cbsa_code").cbsa_name

    def flags(idx, r):
        f = []
        if str(idx) == "804": f.append("Palm Springs boundary is provisional: 28 Coachella Valley ZIPs assigned by Adtaxi, pending a Nielsen check. EASI spending uses the Riverside–San Bernardino metro rate.")
        return f

    meta = {"built": built, "acsYears": aud["meta"]["acsYears"]}
    json.dump({"level": "dma", "meta": meta, "rows": rows(dma, lambda i: tidy(dname.get(i, i)), flags)}, open(os.path.join(OUT, "dma.json"), "w"), separators=(",", ":"))
    json.dump({"level": "metro", "meta": meta, "rows": rows(met, lambda i: mname.get(i, i))}, open(os.path.join(OUT, "metro.json"), "w"), separators=(",", ":"))
    cname = county_names()
    json.dump({"level": "county", "meta": meta, "rows": mark_unranked(rows(cty, lambda i: cname.get(str(i), str(i)), lambda i, r: county_flag(r)), cty)},
              open(os.path.join(OUT, "county.json"), "w"), separators=(",", ":"))
    json.dump({"level": "state", "meta": meta, "rows": rows(stt, lambda i: STATE_NAMES.get(str(i), str(i)))},
              open(os.path.join(OUT, "state.json"), "w"), separators=(",", ":"))
    from build_state_extra import patch as _state_extra; _state_extra(OUT)   # state-only BEA/IRS/Census/DOE figures (context, not scored)
    # DMA and metro parts inside each state, ranked within the state
    for st_, lv_, df_, part_ in state_pieces(zd, zm, frame, lambda d: score(d, parts=COUNTY_PARTS, mask=piece_mask(d))):
        names_ = (lambda i: tidy(dname.get(i, i))) if lv_ == "dma" else (lambda i: mname.get(i, i))
        fld_ = os.path.join(OUT, "state_" + lv_); os.makedirs(fld_, exist_ok=True)
        rows_ = piece_rows(rows(df_, lambda i: piece_name(names_(i), str(i) in part_, st_)), df_, part_, st_, lv_)
        json.dump({"level": lv_, "parent": {"level": "state", "id": st_}, "meta": meta, "rows": rows_},
                  open(os.path.join(fld_, st_ + ".json"), "w"), separators=(",", ":"))
    json.dump({"level": "us", "meta": meta, "rows": rows(us, lambda i: "United States")}, open(os.path.join(OUT, "us.json"), "w"), separators=(",", ":"))

    nfiles = 0
    for level, col, src_ in (("dma", "dma_code", zd), ("metro", "cbsa_code", zm),
                             ("county", "county_fips", z[z.county_fips.astype(str).str.len() == 5]), ("state", "state_fips", state_zips(z))):
        folder = os.path.join(OUT, "zip", level); os.makedirs(folder, exist_ok=True)
        for code, g in src_.groupby(col):
            df = g.set_index("zip")
            f = pd.DataFrame(index=df.index)
            for c in SUM_COLS: f[c] = df[c]
            f["adults"] = df.adults18
            f["density"] = (df.households / df.land).where(df.land > 0)
            for k, (n, d) in RATE_PARTS.items(): f[k] = (df[n] / df[d]).where(df[d] > 0)
            gq = f.households.fillna(0) < 0.15 * f.population
            ok = (f.population >= MIN_POP) & ~gq
            f = score(f, parts=ZIP_PARTS, mask=ok)
            city = df.city.fillna("")
            out = rows(f, lambda i: f"{i} {city.get(i, '')}".strip())
            for row in out:
                if f.loc[row["id"], "population"] < MIN_POP:
                    row["u"] = 1; row["f"].append(f"Fewer than {MIN_POP} residents, so this ZIP isn't ranked.")
                elif gq.get(row["id"], False):
                    row["u"] = 1; row["f"].append("Mostly group quarters (a campus, base or institution, with few households), so this ZIP isn't ranked.")
                for s in SUBCATS: row["v"].pop(f"category@{s['id']}", None); row["v"].pop(f"comp@{s['id']}", None)
            json.dump({"level": "zip", "parent": {"level": level, "id": code}, "rows": out},
                      open(os.path.join(folder, f"{code}.json"), "w"), separators=(",", ":"))
            nfiles += 1
    log(f"Wrote {len(dma)} DMAs, {len(met)} metros, {len(cty)} counties and {nfiles} ZIP files to {OUT}")


if __name__ == "__main__":
    main()
