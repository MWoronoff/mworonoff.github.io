"""Builds the Restaurant Market Analyzer data (Market Potential Scores) into restaurants/data/.

Shows restaurants where their likely customers are, for five lines: quick-service (QSR), fast casual, pizza and
delivery, full-service, and catering. Runs offline from files already in this repo (no downloads):
  - data-build/master/cbp_zip_naics.csv.gz: Census ZIP Code Business Patterns 2023 establishments by NAICS. ZIP cells
    with fewer than 3 businesses aren't published, so county and market counts are the sum of published ZIP cells.
  - shared/audience/zip_audience*.json: Census ACS 2020-2024 by ZIP (households, ages, income, children, owners,
    single-family homes)
  - data-build/master/zip_deluxe.csv.gz: land area by ZIP (square miles), for households per square mile
  - data-build/sources/easi_restaurant_spend_dma.csv / _metro.csv: EASI 2025 household spending on food away from home:
    fast food, full-service restaurants and catered affairs
Customer profiles (which Census measures drive each line's Consumer Demand) come from 2026 AudienceSCAN demographics:
  Fast Food Customers (QSR), Restaurant or Takeout Customers (fast casual, full-service), Pizza Pick-Up or Delivery
  Customers, Party Hosts / Attendees (catering). See the DEMAND notes below.

  python3 data-build/build_restaurants.py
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
OUT = os.path.join(ROOT, "restaurants", "data")
MIN_POP = 500
CBP_YEAR = 2023

# Market Potential Score: where a restaurant's likely customers are. Each part is a percentile (0-100).
WEIGHTS = {"demand": 0.40, "category": 0.25, "spend": 0.15, "comp": 0.20}
ZIP_PARTS = ("demand", "spend")      # ZIPs: no EASI spending by ZIP, and ZIP business counts are suppressed under 3
PALM_SPRINGS, RIVERSIDE_METRO = "804", "40140"

# naics: the line's competitors (Census NAICS). easi: EASI spending line. demand: Census measure -> weight, set from each
# AudienceSCAN profile's biggest differences vs. all U.S. adults (2026):
#   Fast Food Customers: children 2-17 at home +18-35%, ages 35-54 +12-14%, urban +9%; income and owning about average
#   Restaurant or Takeout Customers: income $150K+ +38%, homeowners +11%, children 10-15 +28-34%, suburban +8%
#   Pizza Pick-Up or Delivery: children 2-17 +40-47%, ages 25-54 +18-31%, urban +20%; income and owning about average
#   Party Hosts / Attendees: income $150K+ +39%, $75-150K +16%, homeowners +13%, children 6-17 +24-32%, suburban +8%
SUBCATS = [
    {"id": "qsr", "label": "Quick-service / fast food (QSR)", "naics": ["722513", "722515"], "easi": ["fast_food"],
     "demand": {"kids_share": 2, "hh_kids": 1, "a35_54": 1, "density": 1}},
    {"id": "fastcasual", "label": "Fast casual (upscale counter service)", "naics": ["722513"], "easi": ["fast_food"],
     "demand": {"inc150_share": 2, "own_share": 1, "kids_share": 1, "sfd_share": 0.5}},
    {"id": "pizza", "label": "Pizza and delivery", "naics": ["722513"], "easi": ["fast_food"],
     "demand": {"kids_share": 2, "hh_kids": 1, "a25_54": 1, "density": 1.5}},
    {"id": "full", "label": "Full-service (casual and family)", "naics": ["722511"], "easi": ["full_service"],
     "demand": {"inc150_share": 2, "own_share": 1, "kids_share": 1, "households": 1, "sfd_share": 0.5}},
    {"id": "catering", "label": "Catering", "naics": ["722320"], "easi": ["catered"],
     "demand": {"inc150_share": 2, "inc75_share": 1, "own_share": 1, "kids_share": 1, "sfd_share": 0.5}},
]
ALL_NAICS = sorted({n for s in SUBCATS for n in s["naics"]} | {"722511", "722513", "722515", "722320"})
DEMAND_LABELS = {"kids_share": "Share of households with children", "hh_kids": "Households with children",
                 "a35_54": "Adults 35-54", "a25_54": "Adults 25-54", "density": "Households per square mile",
                 "inc150_share": "Share of households earning $150K+", "inc75_share": "Share of households earning $75K+",
                 "own_share": "Homeowner share", "sfd_share": "Share of owner homes that are single-family detached",
                 "households": "Households"}
COUNTS = ["population", "households", "adults", "owners", "hh_kids", "a25_54", "a35_54", "inc75", "inc150"]
RATE_PARTS = {"own_share": ("owners", "hh_tot"), "kids_share": ("hh_kids", "hh_tot"), "sfd_share": ("sfd_own", "hu_tot"),
              "inc75_share": ("inc75", "inc_tot"), "inc150_share": ("inc150", "inc_tot")}
RATES = list(RATE_PARTS)


def log(*a): print(*a, flush=True)


def self_test():
    s = pct(pd.Series([10, 20, 30, 40, np.nan]))
    assert list(s[:4]) == [25.0, 50.0, 75.0, 100.0] and np.isnan(s[4]), s
    c = combine([pd.Series([100.0, np.nan]), pd.Series([0.0, 50.0])], [0.40, 0.25])
    assert abs(c[0] - 40 / 0.65) < 1e-9 and c[1] == 50.0, c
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

    # Geography
    z = pd.read_csv(os.path.join(GEO, "zip_geo.csv"), dtype={"zip": str, "county_fips": str, "cbsa_code": str, "dma_code": str})
    z["cbsa_code"] = z.cbsa_code.fillna(""); z["dma_code"] = z.dma_code.fillna("0")
    met_list = pd.read_csv(os.path.join(GEO, "metro_list.csv"), dtype={"cbsa_code": str})
    metros = set(met_list[met_list.cbsa_type == "Metro"].cbsa_code)
    dma_list = pd.read_csv(os.path.join(GEO, "dma_list.csv"), dtype={"dma_code": str})
    dma_list = dma_list[dma_list.dma_code != "0"]

    # ACS by ZIP
    aud = json.load(open(os.path.join(ROOT, "shared", "audience", "zip_audience.json")))
    main_cols = ["adults18", "hh_kids", "hh_tot", "inc_tot", "inc_75_100", "inc_100_150", "inc_150_200", "inc_200p", "own_tot",
                 "m25_34", "m35_44", "m45_54", "f25_34", "f35_44", "f45_54"]
    acs = load_audience("zip_audience.json", main_cols).merge(load_audience("zip_audience_home.json", ["sfd_own", "hu_tot"]), on="zip", how="left")
    acs["inc75"] = acs[["inc_75_100", "inc_100_150", "inc_150_200", "inc_200p"]].sum(axis=1, min_count=4)
    acs["inc150"] = acs[["inc_150_200", "inc_200p"]].sum(axis=1, min_count=2)
    acs["a35_54"] = acs[["m35_44", "m45_54", "f35_44", "f45_54"]].sum(axis=1, min_count=4)
    acs["a25_54"] = acs.a35_54 + acs.m25_34 + acs.f25_34
    acs = acs.rename(columns={"own_tot": "owners"})
    z = z.merge(acs[["zip", "adults18", "hh_kids", "hh_tot", "inc_tot", "inc75", "inc150", "owners", "a35_54", "a25_54", "sfd_own", "hu_tot"]],
                on="zip", how="left")
    land = pd.read_csv(os.path.join(MASTER, "zip_deluxe.csv.gz"), dtype={"zip": str}, usecols=["zip", "dlx_landarea"])
    z["land"] = z.zip.map(land.drop_duplicates("zip").set_index("zip").dlx_landarea.astype(float))
    rep.append(("Land area matched (Deluxe, square miles)", "PASS" if z.land.notna().mean() > 0.9 else "FAIL", f"{z.land.notna().mean():.1%} of ZIPs"))

    # Business Patterns by ZIP (2023): restaurants by line
    cb = pd.read_csv(os.path.join(MASTER, "cbp_zip_naics.csv.gz"), dtype={"zip": str, "naics": str}, usecols=["zip", "naics", "est"])
    cb = cb[cb.naics.isin(ALL_NAICS)]
    cb["est"] = pd.to_numeric(cb.est, errors="coerce").fillna(0)
    piv = cb.pivot_table(index="zip", columns="naics", values="est", aggfunc="sum").fillna(0)
    for n in ALL_NAICS:
        if n not in piv.columns: piv[n] = 0.0
    for s in SUBCATS:
        z[f"zest_{s['id']}"] = z.zip.map(piv[s["naics"]].sum(axis=1)).fillna(0)
    z["zest_all"] = z.zip.map(piv[["722511", "722513", "722515", "722320"]].sum(axis=1)).fillna(0)
    nat = {n: int(piv[n].sum()) for n in ALL_NAICS}
    rep.append(("Restaurants counted (Census ZIP Code Business Patterns 2023)", "PASS" if 200000 <= nat["722511"] <= 300000 and 200000 <= nat["722513"] <= 320000 else "FAIL",
                f"full-service 722511: {nat['722511']:,}; limited-service 722513: {nat['722513']:,}; snack and coffee 722515: {nat['722515']:,}; caterers 722320: {nat['722320']:,}"))
    rep.append(("ZIP cells withheld", "INFO", "Census doesn't publish ZIP cells with fewer than 3 businesses, so area counts slightly undercount"))

    SUM_COLS = ["population", "households", "adults18", "owners", "hh_kids", "hh_tot", "inc_tot", "inc75", "inc150", "a35_54", "a25_54",
                "sfd_own", "hu_tot"] + [f"zest_{s['id']}" for s in SUBCATS] + ["zest_all"]

    def agg(g):
        r = {c: g[c].sum(min_count=1) for c in SUM_COLS}
        r["adults"] = r.pop("adults18")
        lnd = g.land.where(g.land > 0).sum()
        r["density"] = g.households.where(g.land > 0, 0).sum() / lnd if lnd > 0 else np.nan
        for k, (n, d) in RATE_PARTS.items():
            den = r[d]; r[k] = r[n] / den if den and den > 0 else np.nan
        r["est"] = r.pop("zest_all")
        for s in SUBCATS: r[f"est@{s['id']}"] = r.pop(f"zest_{s['id']}")
        return r

    def frame(groups):
        return pd.DataFrame.from_dict({k: agg(g) for k, g in groups}, orient="index")

    def score(df, parts=tuple(WEIGHTS), mask=None):
        if mask is None: mask = pd.Series(True, index=df.index)
        P = lambda s: pct(s.where(mask))
        df["per10k"] = (df.est / df.households * 1e4).where(df.households > 0)
        spend = P(df.inc75_share)
        dem_pct = {k: P(df[k]) for k in DEMAND_LABELS if k in df.columns}
        for s in SUBCATS:
            i = s["id"]
            df[f"per10k@{i}"] = (df[f"est@{i}"] / df.households * 1e4).where(df.households > 0)
            ks = [k for k in s["demand"] if k in dem_pct and df[k].notna().any()]
            df[f"demand@{i}"] = combine([dem_pct[k] for k in ks], [s["demand"][k] for k in ks]) if ks else np.nan
            if "category" in parts and f"easi_hh@{i}" in df.columns:
                df[f"category@{i}"] = combine([P(df[f"easi_hh@{i}"]), P(df[f"easi_total@{i}"])], [0.5, 0.5])
            else:
                df[f"category@{i}"] = np.nan
            df[f"spend@{i}"] = spend
            df[f"comp@{i}"] = P(-df[f"per10k@{i}"]) if "comp" in parts else np.nan
            cols = [df[f"{c}@{i}"] for c in parts]
            full = pd.concat(cols, axis=1).notna().all(axis=1)
            df[f"score@{i}"] = combine(cols, [WEIGHTS[c] for c in parts]).where(full & mask).round(3)
            for c in WEIGHTS: df[f"{c}@{i}"] = pd.to_numeric(df[f"{c}@{i}"], errors="coerce").round(2)
            under = (df[f"demand@{i}"] >= 70) & (P(df[f"per10k@{i}"]) <= 30)
            known = df[f"demand@{i}"].notna() & df[f"per10k@{i}"].notna() & mask
            if "comp" not in parts: known &= df[f"per10k@{i}"] > 0
            df[f"under@{i}"] = np.where(under & known, "Yes", np.where(known, "No", None))
        return df

    # EASI spending. Totals = per-household spending x this site's households (same boundaries as everything else).
    src = os.path.join(HERE, "sources")
    sd = pd.read_csv(os.path.join(src, "easi_restaurant_spend_dma.csv"))
    xw = pd.read_csv(os.path.join(src, "easi_dma_crosswalk.csv"), dtype={"dma_code": str})
    sd = sd.merge(xw[["easi_market", "dma_code"]], left_on="market", right_on="easi_market", how="left")
    if sd.dma_code.isna().any(): sys.exit("easi_dma_crosswalk.csv is missing EASI DMAs: " + ", ".join(sd[sd.dma_code.isna()].market))
    sm = pd.read_csv(os.path.join(src, "easi_restaurant_spend_metro.csv"))
    em = pd.read_csv(os.path.join(src, "easi_metro_2025.csv"), dtype={"cbsa_code": str})
    key = lambda t: re.sub(r"[^a-z0-9]", "", str(t).lower())
    sm["cbsa_code"] = sm.market.map(key).map(dict(zip(em.metro.map(key), em.cbsa_code)))
    rep.append(("EASI metros matched to metro codes", "PASS" if sm.cbsa_code.notna().mean() > 0.97 else "FAIL", f"{int(sm.cbsa_code.notna().sum())} of {len(sm)}"))
    per = {}
    for lvl, d_, idx in (("dma", sd, "dma_code"), ("metro", sm.dropna(subset=["cbsa_code"]), "cbsa_code")):
        d_ = d_.set_index(idx)
        per[lvl] = pd.DataFrame({s["id"]: sum(d_[f"{e}_per_hh"] for e in s["easi"]) for s in SUBCATS})
        per[lvl]["away"] = d_["food_away_per_hh"]; per[lvl]["away_share"] = d_["food_away_total"] / d_["food_total"]
    us_hh = {s["id"]: sum(sd[f"{e}_total"].sum() for e in s["easi"]) / sd.households.sum() for s in SUBCATS}
    us_away_share = sd.food_away_total.sum() / sd.food_total.sum()
    if PALM_SPRINGS not in per["dma"].index and RIVERSIDE_METRO in per["metro"].index:
        per["dma"].loc[PALM_SPRINGS] = per["metro"].loc[RIVERSIDE_METRO]
        rep.append(("EASI spending: Palm Springs", "INFO", "EASI includes Palm Springs in Los Angeles; the provisional Palm Springs DMA uses the Riverside–San Bernardino metro's per-household spending"))
    rep.append(("EASI U.S. spending per household", "INFO", "; ".join(f"{s['label']} ${us_hh[s['id']]:,.2f}" for s in SUBCATS) + f"; eating out is {us_away_share:.1%} of all food spending"))

    def add_easi(df, lvl, label):
        p = per[lvl]
        for s in SUBCATS:
            i = s["id"]
            df[f"easi_hh@{i}"] = df.index.map(p[i]).astype(float)
            df[f"easi_total@{i}"] = df[f"easi_hh@{i}"] * df.households
            df[f"easi_idx@{i}"] = (df[f"easi_hh@{i}"] / us_hh[i] * 100).round(0)
        df["away_share"] = df.index.map(p["away_share"]).astype(float)
        miss = [str(i) for i in df.index if df.at[i, "easi_hh@qsr"] != df.at[i, "easi_hh@qsr"]]
        rep.append((f"EASI spending matched to {label}", "PASS" if not miss else "FAIL", f"{len(df) - len(miss)} of {len(df)}" + (f"; missing {miss[:8]}" if miss else "")))

    zd = z[z.dma_code != "0"]
    dma = frame(zd.groupby("dma_code")); add_easi(dma, "dma", "DMAs"); dma = score(dma)
    zm = z[z.cbsa_code.isin(metros)]
    met = frame(zm.groupby("cbsa_code")); add_easi(met, "metro", "metros"); met = score(met)
    cty = county_frame(z, frame); cty = score(cty, parts=COUNTY_PARTS, mask=county_mask(cty))
    stt = state_frame(z, frame); stt = score(stt, parts=COUNTY_PARTS, mask=state_mask(stt))
    us = frame([("us", z)])
    us["per10k"] = us.est / us.households * 1e4
    for s in SUBCATS:
        i = s["id"]; us[f"easi_hh@{i}"] = us_hh[i]; us[f"easi_total@{i}"] = us_hh[i] * us.households; us[f"easi_idx@{i}"] = 100.0
        us[f"per10k@{i}"] = us[f"est@{i}"] / us.households * 1e4
    us["away_share"] = us_away_share
    r_ = dma["easi_total@full"].sum() / sd.full_service_total.sum()
    rep.append(("EASI full-service total, DMAs vs. EASI's own total", "PASS" if 0.95 <= r_ <= 1.05 else "FAIL", f"{r_:.1%} of EASI's ${sd.full_service_total.sum() / 1e9:,.1f}B"))

    # ---------------- Checks ----------------
    for name, df in (("DMA", dma), ("Metro", met)):
        sc = df[[f"score@{s['id']}" for s in SUBCATS]]
        bad = int(((sc < 0) | (sc > 100)).sum().sum())
        rep.append((f"{name} scores within 0–100", "PASS" if bad == 0 else "FAIL", f"{bad} out of range; {int(sc.notna().sum().sum()):,} scores computed, {int(sc.isna().sum().sum()):,} not computed (missing input)"))
    tot_d, tot_z = dma.est.sum(), zd.zest_all.sum()
    rep.append(("DMA roll-up matches ZIP totals: restaurants and caterers", "PASS" if abs(tot_d - tot_z) <= 0.5 else "FAIL", f"DMAs {int(tot_d):,} vs ZIPs {int(tot_z):,}"))
    for k, lo, hi in (("own_share", .58, .72), ("kids_share", .22, .36), ("inc75_share", .35, .60), ("inc150_share", .12, .30)):
        v_ = us[k].iloc[0]
        rep.append((f"U.S. {DEMAND_LABELS.get(k, k).lower()}", "PASS" if lo <= v_ <= hi else "FAIL", f"{v_:.1%} (expected {lo:.0%}–{hi:.0%})"))
    # Lines should differ: rank correlation of DMA scores between lines
    cor = dma[[f"score@{s['id']}" for s in SUBCATS]].rank().corr()
    rep.append(("Lines rank DMAs differently (rank correlation between lines)", "INFO",
                "; ".join(f"{a}/{b} {cor.loc[f'score@{a}', f'score@{b}']:.2f}" for a, b in (("qsr", "full"), ("qsr", "pizza"), ("fastcasual", "full"), ("full", "catering")))))
    county_checks(rep, cty, [x["id"] for x in SUBCATS])
    state_checks(rep, stt, [x["id"] for x in SUBCATS])

    failed = [r for r in rep if r[1] == "FAIL"]
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "restaurants_report.md"), "w") as f:
        f.write(f"# Restaurants data check report\n\nBuilt {built}. Result: **{'FAILED' if failed else 'PASSED'}**\n\n| Check | Result | Detail |\n| --- | --- | --- |\n")
        for r in rep: f.write(f"| {r[0]} | {r[1]} | {r[2]} |\n")
    for r in rep: log(f"[{r[1]}] {r[0]}: {r[2]}")
    if failed: sys.exit("A check failed; the Restaurants data was not updated. See restaurants/data/restaurants_report.md.")

    # ---------------- Write ----------------
    keep = COUNTS + RATES + ["density", "est", "per10k", "away_share"]
    per_sub = ["score", "demand", "category", "spend", "comp", "under", "easi_hh", "easi_total", "easi_idx", "est", "per10k"]
    SCORE_KEYS = ("score", "demand", "category", "spend", "comp")
    INTS = COUNTS + ["est"]
    SUB_INTS = ("easi_total", "easi_idx", "est")
    OUTKEY = {"est": "linest", "per10k": "lineper"}   # this line's competitors (the plain est and per10k are all restaurants)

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
                        x = clean(r[k]); ok_ = OUTKEY.get(p, p) + "@" + s["id"]
                        v[ok_] = (round(x, 3 if p == "score" else 2) if p in SCORE_KEYS else int(round(x))) if (p in SCORE_KEYS or p in SUB_INTS) and x is not None else x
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

    meta = {"built": built, "cbpYear": CBP_YEAR, "acsYears": aud["meta"]["acsYears"]}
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

    # ZIPs inside each market, ranked within the market
    nfiles = 0
    for level, col, src_ in (("dma", "dma_code", zd), ("metro", "cbsa_code", zm),
                             ("county", "county_fips", z[z.county_fips.astype(str).str.len() == 5]), ("state", "state_fips", state_zips(z))):
        folder = os.path.join(OUT, "zip", level); os.makedirs(folder, exist_ok=True)
        for code, g in src_.groupby(col):
            df = g.set_index("zip")
            f = pd.DataFrame(index=df.index)
            for c in SUM_COLS:
                if not c.startswith("zest_"): f[c] = df[c]
            f["adults"] = df.adults18
            f["density"] = (df.households / df.land).where(df.land > 0)
            for k, (n, d) in RATE_PARTS.items(): f[k] = (df[n] / df[d]).where(df[d] > 0)
            f["est"] = df.zest_all
            for s in SUBCATS: f[f"est@{s['id']}"] = df[f"zest_{s['id']}"]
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
