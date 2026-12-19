"""Builds the Education Market Analyzer data (Market Potential Scores) into higher-ed/data/.

The analyzer shows colleges and schools where their potential students are and how to focus ad dollars geographically.

Sources, all public downloads with no key (plus Adtaxi's EASI files in data-build/sources):
  - Department of Education IPEDS institution directory (HD file): every college, university, community college and
    career school that takes federal student aid, with its type, level and address. These are the competitors.
  - shared/audience/zip_audience.json: Census ACS ages, education, income, employment and Hispanic origin by ZIP
    (built earlier in the same workflow)
  - data-build/sources/easi_education_spend_dma.csv / _metro.csv: EASI 2025 household spending on college tuition
    (Category Spending); easi_dma_crosswalk.csv ties EASI's DMA names to DMA codes
Geography comes from data-build/geo (ZIP -> metro, DMA).

  python3 data-build/build_higher_ed.py              # live (GitHub Actions)
  python3 data-build/build_higher_ed.py --cache DIR  # read a saved IPEDS file (HD<year>.zip) from DIR (tests)
"""
import argparse, datetime, io, json, os, re, sys, zipfile
import numpy as np
import pandas as pd
from build_healthcare import get, pct, combine, zcta_land, cbp_years, zbp
from county_level import county_frame, county_mask, county_checks, county_flag, county_names, mark_unranked, COUNTY_PARTS, state_frame, state_mask, state_checks, state_zips, STATE_NAMES, state_pieces, piece_name, piece_rows, piece_mask

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
GEO = os.path.join(HERE, "geo")
OUT = os.path.join(ROOT, "higher-ed", "data")
MIN_POP = 500
IPEDS = "https://nces.ed.gov/ipeds/datacenter/data/HD{y}.zip"

# Market Potential Score: where a school's potential students are. Each part is a percentile (0-100).
WEIGHTS = {"demand": 0.40, "category": 0.25, "spend": 0.15, "comp": 0.20}
ZIP_PARTS = ("demand", "spend")      # ZIPs: no EASI spending by ZIP, and most ZIPs have no school at all
PALM_SPRINGS, RIVERSIDE_METRO = "804", "40140"

SUBCATS = [
    {"id": "fouryear", "label": "Four-year colleges and universities", "demand": ["age15_24", "age15_24_share", "inc100_share"]},
    {"id": "community", "label": "Community colleges", "demand": ["age18_24", "hs_only", "hs_share"]},
    {"id": "trade", "label": "Trade and career schools", "demand": ["nodeg18_34", "nodeg_share", "unemp_rate"]},
    # Graduate: Scarborough degree holders going back for another degree or certificate skew 18-34 (index 205-249) and $50K-$249K (121-128)
    {"id": "graduate", "label": "Graduate and professional programs", "demand": ["ba_only", "ba_share", "a18_34_share", "inc50_share"]},
    {"id": "adult", "label": "Adult and online degree completion", "demand": ["somecol25_64", "somecol_share"]},
    # Private high schools: the audience is the students' parents. Demand = where families already choose private
    # high school (Census ACS B14002: share of grade 9-12 students in private school), kids 10-17 (current high
    # schoolers plus the middle schoolers whose families are choosing now), adults with a bachelor's or higher (NCES:
    # about two-thirds of private school students have such a parent) and households earning $150K+ (AudienceSCAN
    # 2026 tuition payers: 37.5%, +56%). Competitors: private elementary and secondary schools (Census
    # Business Patterns NAICS 611110; public schools aren't counted). Category Spending: EASI K-12 tuition.
    {"id": "privatehs", "label": "Private high schools", "demand": ["priv912_share", "kids10_17", "kids10_17_share", "baplus_share", "inc150_share"], "easi": "k12", "cbp": "611110"},
]
DEMAND_LABELS = {"age15_24": "Ages 15-24", "age15_24_share": "Share ages 15-24", "inc100_share": "Households earning $100K+",
                 "age18_24": "Ages 18-24", "hs_only": "Adults whose highest education is high school", "hs_share": "Share whose highest is high school",
                 "nodeg18_34": "Adults 18-34 without a college degree", "nodeg_share": "Share of 18-34s without a degree",
                 "unemp_rate": "Unemployment rate", "ba_only": "Adults whose highest degree is a bachelor's",
                 "ba_share": "Share whose highest is a bachelor's", "somecol25_64": "Adults 25-64 with some college, no degree",
                 "somecol_share": "Share of 25-64s with some college, no degree",
                 "a18_34_share": "Share of adults 18-34", "inc50_share": "Households earning $50K+",
                 "age15_17": "Teens 15-17", "age15_17_share": "Share of residents 15-17", "a35_54_share": "Share of adults 35-54",
                 "inc150_share": "Households earning $150K+", "kids10_17": "Kids 10-17", "kids10_17_share": "Share of residents 10-17",
                 "priv912_share": "Share of high school students in private school", "baplus_share": "Adults 25+ with a bachelor's degree or higher"}
COUNTS = ["population", "households", "age15_24", "age18_24", "hs_only", "nodeg18_34", "ba_only", "somecol25_64", "enr_college", "age15_17", "kids10_17", "hs912", "priv912"]
# numerator, denominator for each rate (summed over ZIPs, so markets get true rates)
RATE_PARTS = {"age15_24_share": ("age15_24", "acs_pop"), "hs_share": ("hs_only", "adults25"), "nodeg_share": ("nodeg18_34", "pop18_34"),
              "ba_share": ("ba_only", "adults25"), "somecol_share": ("somecol25_64", "pop25_64"), "unemp_rate": ("unemployed", "labor_civ"),
              "inc75_share": ("inc75", "inc_tot"), "inc100_share": ("inc100", "inc_tot"), "hisp_share": ("hispanic", "hisp_tot"),
              "a18_34_share": ("pop18_34", "adults18"), "inc50_share": ("inc50", "inc_tot"),
              "age15_17_share": ("age15_17", "acs_pop"), "kids10_17_share": ("kids10_17", "acs_pop"),
              "priv912_share": ("priv912", "hs912"), "baplus_share": ("baplus", "adults25"), "a35_54_share": ("a35_54", "adults18"), "inc150_share": ("inc150", "inc_tot")}
RATES = list(RATE_PARTS)
ACS_COLS = ["acs_pop", "m15_17", "m18_24", "f15_17", "f18_24", "inc_tot", "inc_75_100", "inc_100_150", "inc_150_200", "inc_200p",
            "adults25", "hs_only", "ba_only", "pop18_34", "nodeg18_34", "pop25_64", "somecol25_64", "labor_civ", "unemployed",
            "hispanic", "hisp_tot", "enr_college", "adults18", "inc_lt35", "inc_35_50", "m35_44", "m45_54", "f35_44", "f45_54", "grad_deg"]
# Expected counts of active schools of each type nationwide (IPEDS has about 5,800-6,300 Title IV schools in all)
BENCH = {"privatehs": (8000, 30000), "all": (5000, 7500), "fouryear": (1800, 3100), "community": (750, 1350), "trade": (1700, 3900), "graduate": (1400, 2600), "adult": (3000, 4600)}
SUB_DEF = {"fouryear": "public and private schools whose highest award is a bachelor's or higher, excluding mainly two-year colleges",
           "community": "public two-year colleges, plus public colleges that are mainly two-year but offer a few bachelor's degrees",
           "trade": "private two-year schools and all schools whose programs run under two years (technical, nursing, cosmetology, CDL and others)",
           "graduate": "schools that award master's, professional or doctoral degrees",
           "adult": "all degree-granting colleges and universities"}


def log(*a): print(*a, flush=True)


def self_test():
    s = pct(pd.Series([10, 20, 30, 40, np.nan]))
    assert list(s[:4]) == [25.0, 50.0, 75.0, 100.0] and np.isnan(s[4]), s
    c = combine([pd.Series([100.0, np.nan]), pd.Series([0.0, 50.0])], [0.40, 0.25])
    assert abs(c[0] - 40 / 0.65) < 1e-9 and c[1] == 50.0, c
    assert abs(sum(WEIGHTS.values()) - 1) < 1e-9, WEIGHTS
    t = pd.DataFrame({"SECTOR": [1, 1, 4, 6, 9, 2], "HLOFFER": [9, 5, 3, 3, 1, 7], "DEGGRANT": [1, 1, 1, 1, 2, 1], "CB": [15, 2, 3, -2, -2, 20]})
    f = classify(t, "CB")
    assert list(f.fouryear) == [True, False, False, False, False, True], f.fouryear.tolist()
    assert list(f.community) == [False, True, True, False, False, False], f.community.tolist()
    assert list(f.trade) == [False, False, False, True, True, False], f.trade.tolist()
    assert list(f.graduate) == [True, False, False, False, False, True], f.graduate.tolist()
    assert list(f.adult) == [True, True, True, True, False, True], f.adult.tolist()
    return "percentile, weighted-average and school-type hand checks reproduce exactly"


def classify(d, cb):
    """Which subcategories each school competes in. cb = the Carnegie basic classification column (or None)."""
    sec, hl = d.SECTOR, d.HLOFFER
    twoyear_carnegie = d[cb].between(1, 14) if cb else pd.Series(False, index=d.index)   # associate's colleges, 2-year special focus,
    out = pd.DataFrame(index=d.index)                                                        # associate's-dominant baccalaureate
    out["fouryear"] = sec.isin([1, 2, 3]) & (hl >= 5) & ~twoyear_carnegie
    out["community"] = (sec == 4) | ((sec == 1) & twoyear_carnegie)
    out["trade"] = sec.isin([5, 6, 7, 8, 9])
    out["graduate"] = sec.isin([1, 2, 3]) & (hl >= 7)
    out["adult"] = sec.isin([1, 2, 3, 4, 5, 6]) & (d.DEGGRANT == 1)
    return out


def load_ipeds(cache, rep):
    this = datetime.date.today().year
    for y in range(this, this - 6, -1):
        name = f"HD{y}.zip"
        if cache:
            p = os.path.join(cache, name)
            if not os.path.exists(p): continue
            blob = open(p, "rb").read()
        else:
            try:
                blob = get(IPEDS.format(y=y), tries=2, timeout=300)
            except Exception as e:
                log(f"IPEDS {y}: not available -> {e}"); continue
        try:
            zf = zipfile.ZipFile(io.BytesIO(blob))
        except zipfile.BadZipFile:
            log(f"IPEDS {y}: the download wasn't a zip file (the site may have sent a web page instead)"); continue
        csvs = sorted([n for n in zf.namelist() if n.lower().endswith(".csv")], key=lambda n: ("_rv" not in n.lower(), n))
        if not csvs: continue
        d = pd.read_csv(zf.open(csvs[0]), dtype=str, encoding="latin-1")
        d.columns = [re.sub(r"^[^A-Z0-9]+", "", c.strip().upper()) for c in d.columns]   # drops a byte-order mark read as text
        rep.append(("IPEDS institution directory", "INFO", f"{y} ({csvs[0]}, {len(d):,} records)"))
        return y, d
    sys.exit("No IPEDS institution directory (HD file) could be downloaded from nces.ed.gov.")


ACS_BULK = "https://www2.census.gov/programs-surveys/acs/summary_file/{y}/table-based-SF/data/5YRData/acsdt5y{y}-{t}.dat"


def private_hs(years, cache, rep):
    """Census ACS 5-year B14002 (school enrollment by level and type) by ZIP: students in grades 9-12, and those in
    private school (male lines 16 and 18, female 40 and 42). Same release as the rest of the ACS data."""
    y = int(re.findall(r"\d{4}", str(years))[-1])
    name = f"acsdt5y{y}-b14002.dat"
    try:
        if cache and os.path.exists(os.path.join(cache, name)): lines = open(os.path.join(cache, name), encoding="utf-8", errors="replace")
        else: lines = io.StringIO(get(ACS_BULK.format(y=y, t="b14002"), tries=3, timeout=900).decode("utf-8", "replace"))
        hdr = next(lines).rstrip("\r\n").split("|")
        ix = {c: hdr.index(c) for c in ("GEO_ID", "B14002_E016", "B14002_E018", "B14002_E040", "B14002_E042")}
        out = []
        for line in lines:
            if not line.startswith("860Z200US"): continue
            f = line.rstrip("\r\n").split("|")
            v = lambda c: pd.to_numeric(f[ix[c]], errors="coerce")
            out.append((f[ix["GEO_ID"]][9:14], v("B14002_E016") + v("B14002_E040"), v("B14002_E018") + v("B14002_E042")))
        d = pd.DataFrame(out, columns=["zip", "hs912", "priv912"])
        share = d.priv912.sum() / d.hs912.sum()
        rep.append(("Census private high school enrollment (ACS B14002)", "PASS" if 0.04 <= share <= 0.14 else "FAIL",
                    f"{len(d):,} ZIPs; {share:.1%} of U.S. high school students in private school (expected 4–14%)"))
        return d
    except Exception as e:
        rep.append(("Census private high school enrollment (ACS B14002)", "INFO", f"not available ({type(e).__name__}: {str(e)[:120]}); scored without it"))
        return pd.DataFrame({"zip": pd.Series(dtype=str), "hs912": pd.Series(dtype=float), "priv912": pd.Series(dtype=float)})


def main():
    ap_ = argparse.ArgumentParser(); ap_.add_argument("--cache"); a = ap_.parse_args()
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
    acs = pd.DataFrame(aud["cols"])
    miss = [c for c in ACS_COLS if c not in acs.columns]
    if miss: sys.exit(f"shared/audience/zip_audience.json has no Education columns ({miss[:4]}...); the audience step must run first with the new build_audience.py.")
    acs = acs[["zip"] + ACS_COLS].copy()
    acs["age15_24"] = acs[["m15_17", "m18_24", "f15_17", "f18_24"]].sum(axis=1, min_count=4)
    acs["age18_24"] = acs[["m18_24", "f18_24"]].sum(axis=1, min_count=2)
    acs["inc100"] = acs[["inc_100_150", "inc_150_200", "inc_200p"]].sum(axis=1, min_count=3)
    acs["inc75"] = acs.inc100 + acs.inc_75_100
    acs["inc50"] = acs.inc_tot - acs.inc_lt35 - acs.inc_35_50
    acs["age15_17"] = acs[["m15_17", "f15_17"]].sum(axis=1, min_count=2)
    acs["a35_54"] = acs[["m35_44", "m45_54", "f35_44", "f45_54"]].sum(axis=1, min_count=4)
    acs["inc150"] = acs[["inc_150_200", "inc_200p"]].sum(axis=1, min_count=2)
    acs["baplus"] = acs.ba_only + acs.grad_deg
    m = pd.read_csv(os.path.join(HERE, "master", "zip_acs.csv.gz"), dtype={"zip": str}, usecols=["zip", "B01001_E005", "B01001_E029"])
    acs = acs.merge(m, on="zip", how="left")
    acs["kids10_17"] = acs.B01001_E005 + acs.B01001_E029 + acs.age15_17      # Census age groups 10-14 and 15-17
    acs = acs.merge(private_hs(aud["meta"]["acsYears"], a.cache, rep), on="zip", how="left")
    z = z.merge(acs, on="zip", how="left")
    z["land"] = z.zip.map(zcta_land(a.cache, rep))          # square miles, for households per square mile

    # IPEDS schools -> ZIP
    y, d = load_ipeds(a.cache, rep)
    need = ["UNITID", "INSTNM", "ZIP", "SECTOR", "HLOFFER", "DEGGRANT", "LATITUDE", "LONGITUD"]
    miss = [c for c in need if c not in d.columns]
    if miss: sys.exit(f"The IPEDS file is missing columns {miss}; it has {list(d.columns)[:20]}")
    for c in ("SECTOR", "HLOFFER", "DEGGRANT", "CYACTIVE", "PSEFLAG", "LATITUDE", "LONGITUD"):
        if c in d.columns: d[c] = pd.to_numeric(d[c], errors="coerce")
    n0 = len(d)
    if "CYACTIVE" in d.columns: d = d[d.CYACTIVE == 1]
    if "PSEFLAG" in d.columns: d = d[d.PSEFLAG == 1]
    d = d[d.SECTOR.between(1, 9)].copy()
    rep.append(("IPEDS schools kept (active, postsecondary, sectors 1-9)", "INFO", f"{len(d):,} of {n0:,} records"))
    cbs = sorted([c for c in d.columns if re.fullmatch(r"C\d\dBASIC", c)])
    cb = cbs[-1] if cbs else None
    if cb: d[cb] = pd.to_numeric(d[cb], errors="coerce")
    rep.append(("Carnegie classification used to separate two-year from four-year public colleges", "INFO", cb or "none in this file; community colleges are public two-year schools only"))
    d["zip"] = d.ZIP.astype(str).str.extract(r"(\d{5})")[0]
    known = set(z.zip)
    hit = d.zip.isin(known)
    # Schools whose ZIP isn't in the ZIP table go to the nearest ZIP center
    zc = z.dropna(subset=["lat", "lon"])
    far = d[~hit & d.LATITUDE.notna() & d.LONGITUD.notna()]
    if len(far):
        la, lo = np.radians(zc.lat.values), np.radians(zc.lon.values)
        for i, r in far.iterrows():
            p1, l1 = np.radians(r.LATITUDE), np.radians(r.LONGITUD)
            h = np.sin((la - p1) / 2) ** 2 + np.cos(p1) * np.cos(la) * np.sin((lo - l1) / 2) ** 2
            d.at[i, "zip"] = zc.zip.values[int(np.argmin(h))]
    placed = d.zip.isin(known)
    rep.append(("IPEDS schools placed in a ZIP", "PASS" if placed.mean() >= 0.98 else "FAIL",
                f"{int(hit.sum()):,} by their own ZIP, {int((placed & ~hit).sum()):,} by nearest ZIP center, {int((~placed).sum()):,} not placed"))
    d = d[placed]
    flags = classify(d, cb)
    d = pd.concat([d, flags], axis=1)
    lo, hi = BENCH["all"]
    rep.append(("Published benchmark: active Title IV schools", "PASS" if lo <= len(d) <= hi else "FAIL", f"{len(d):,} (expected {lo:,}–{hi:,})"))
    for s in SUBCATS:
        if s.get("cbp"): continue          # counted from Census Business Patterns below
        n = int(d[s["id"]].sum()); lo, hi = BENCH[s["id"]]
        rep.append((f"Schools: {s['label'].lower()}", "PASS" if lo <= n <= hi else "FAIL", f"{n:,} (expected {lo:,}–{hi:,})"))
        z[f"est@{s['id']}"] = z.zip.map(d[d[s["id"]]].groupby("zip").size()).fillna(0)

    # Census ZIP Business Patterns: private schools (public schools are government, outside Business Patterns)
    cbp_subs = [s for s in SUBCATS if s.get("cbp")]
    if cbp_subs:
        cy, zb = cbp_years(a.cache), None
        for y_ in (cy, cy - 1, cy - 2):       # a newly posted year can still be a placeholder, not a zip file
            try: zb = zbp(y_, a.cache); cy = y_; break
            except Exception as e: log(f"ZIP Business Patterns {y_}: not usable -> {e}")
        if zb is None: sys.exit("No ZIP Business Patterns file could be read for private schools.")
        rep.append(("Business Patterns year (private schools)", "INFO", str(cy)))
        for s in cbp_subs:
            hit_ = zb[zb.naics == s["cbp"]]
            z[f"est@{s['id']}"] = z.zip.map(hit_.groupby("zip").est.sum()).fillna(0)
            n = int(hit_.est.sum()); lo, hi = BENCH[s["id"]]
            rep.append((f"Schools: {s['label'].lower()} (NAICS {s['cbp']}, all private K-12)", "PASS" if lo <= n <= hi else "FAIL", f"{n:,} (expected {lo:,}–{hi:,})"))

    # ---------------- Aggregate ----------------
    EST = [f"est@{s['id']}" for s in SUBCATS]

    def agg(g):
        r = {"population": g.population.sum(), "households": g.households.sum()}
        land = g.land.where(g.land > 0).sum()
        r["density"] = g.households.where(g.land > 0, 0).sum() / land if land > 0 else np.nan
        for c in COUNTS[2:]: r[c] = g[c].sum(min_count=1)
        for k, (n, dn) in RATE_PARTS.items():
            den = g[dn].sum(); r[k] = g[n].sum() / den if den > 0 else np.nan
        for c in EST: r[c] = g[c].sum()
        return r

    def frame(groups):
        return pd.DataFrame.from_dict({k: agg(g) for k, g in groups}, orient="index")

    def score(df, parts=tuple(WEIGHTS), mask=None):
        if mask is None: mask = pd.Series(True, index=df.index)
        P = lambda s: pct(s.where(mask))
        spend = P(df.inc75_share)
        cat = combine([P(df.easi_hh), P(df.easi_total)], [0.5, 0.5]) if "category" in parts and "easi_hh" in df.columns else pd.Series(np.nan, index=df.index)
        cat_k12 = combine([P(df.easi_k12_hh), P(df.easi_k12_total)], [0.5, 0.5]) if "category" in parts and "easi_k12_hh" in df.columns else pd.Series(np.nan, index=df.index)
        dem_pct = {k: P(df[k]) for k in DEMAND_LABELS if k in df.columns}
        for s in SUBCATS:
            i = s["id"]
            df[f"per100k@{i}"] = (df[f"est@{i}"] / df.population * 1e5).where(df.population > 0)
            ins = [dem_pct[k] for k in s["demand"] if k in dem_pct and df[k].notna().any()]
            df[f"demand@{i}"] = combine(ins, [1] * len(ins)) if ins else np.nan
            df[f"category@{i}"], df[f"spend@{i}"] = (cat_k12 if s.get("easi") == "k12" else cat), spend
            df[f"comp@{i}"] = P(-df[f"per100k@{i}"]) if "comp" in parts else np.nan
            cols = [df[f"{c}@{i}"] for c in parts]
            full = pd.concat(cols, axis=1).notna().all(axis=1)
            df[f"score@{i}"] = combine(cols, [WEIGHTS[c] for c in parts]).where(full & mask).round(3)
            for c in WEIGHTS: df[f"{c}@{i}"] = df[f"{c}@{i}"].round(2)
            if "comp" in parts:
                under = (df[f"demand@{i}"] >= 70) & (P(df[f"per100k@{i}"]) <= 30)
                known_ = df[f"demand@{i}"].notna() & df[f"per100k@{i}"].notna() & mask
                df[f"under@{i}"] = np.where(under & known_, "Yes", np.where(known_, "No", None))
        return df

    # EASI college tuition. Totals = per-household spending x this site's households (same boundaries as everything else).
    src = os.path.join(HERE, "sources")
    sd = pd.read_csv(os.path.join(src, "easi_education_spend_dma.csv"))
    xw = pd.read_csv(os.path.join(src, "easi_dma_crosswalk.csv"), dtype={"dma_code": str})
    sd = sd.merge(xw[["easi_market", "dma_code"]], left_on="market", right_on="easi_market", how="left")
    if sd.dma_code.isna().any(): sys.exit("easi_dma_crosswalk.csv is missing EASI DMAs: " + ", ".join(sd[sd.dma_code.isna()].market))
    us_hh = sd.college_tuition_total.sum() / sd.households.sum()
    sm = pd.read_csv(os.path.join(src, "easi_education_spend_metro.csv"))
    em = pd.read_csv(os.path.join(src, "easi_metro_2025.csv"), dtype={"cbsa_code": str})
    key = lambda t: re.sub(r"[^a-z0-9]", "", str(t).lower())
    sm["cbsa_code"] = sm.market.map(key).map(dict(zip(em.metro.map(key), em.cbsa_code)))
    hh_dma = sd.set_index("dma_code").college_tuition_per_hh
    hh_met = sm.dropna(subset=["cbsa_code"]).set_index("cbsa_code").college_tuition_per_hh
    if PALM_SPRINGS not in hh_dma.index and RIVERSIDE_METRO in hh_met.index:
        hh_dma.loc[PALM_SPRINGS] = hh_met.loc[RIVERSIDE_METRO]
        rep.append(("EASI college tuition: Palm Springs", "INFO", "EASI includes Palm Springs in Los Angeles; the provisional Palm Springs DMA uses the Riverside–San Bernardino metro's per-household spending"))
    rep.append(("EASI U.S. college tuition per household", "INFO", f"${us_hh:,.2f}"))

    # EASI elementary and high school tuition (private schools), for Private high schools
    kd = pd.read_csv(os.path.join(src, "easi_k12_tuition_dma.csv")).merge(xw[["easi_market", "dma_code"]], left_on="market", right_on="easi_market", how="left")
    if kd.dma_code.isna().any(): sys.exit("easi_dma_crosswalk.csv is missing EASI DMAs: " + ", ".join(kd[kd.dma_code.isna()].market))
    km = pd.read_csv(os.path.join(src, "easi_k12_tuition_metro.csv"))
    km["cbsa_code"] = km.market.map(key).map(dict(zip(em.metro.map(key), em.cbsa_code)))
    k_us = kd.k12_tuition_total.sum() / kd.households.sum()
    k_dma = kd.set_index("dma_code").k12_tuition_per_hh
    k_met = km.dropna(subset=["cbsa_code"]).set_index("cbsa_code").k12_tuition_per_hh
    if PALM_SPRINGS not in k_dma.index and RIVERSIDE_METRO in k_met.index: k_dma.loc[PALM_SPRINGS] = k_met.loc[RIVERSIDE_METRO]
    rep.append(("EASI U.S. elementary and high school tuition per household", "INFO", f"${k_us:,.2f}"))

    def add_k12(df, per_hh, label):
        df["easi_k12_hh"] = df.index.map(per_hh).astype(float)
        df["easi_k12_total"] = df.easi_k12_hh * df.households
        df["easi_k12_idx"] = (df.easi_k12_hh / k_us * 100).round(0)
        miss = int(df.easi_k12_hh.isna().sum())
        rep.append((f"EASI K-12 tuition matched to {label}", "PASS" if miss <= (2 if label == "metros" else 0) else "FAIL", f"{len(df) - miss} of {len(df)}"))

    def add_easi(df, per_hh, label):
        df["easi_hh"] = df.index.map(per_hh).astype(float)
        df["easi_total"] = df.easi_hh * df.households
        df["easi_idx"] = (df.easi_hh / us_hh * 100).round(0)
        miss = [str(i) for i in df.index if df.at[i, "easi_hh"] != df.at[i, "easi_hh"]]
        rep.append((f"EASI college tuition matched to {label}", "PASS" if not miss else "FAIL", f"{len(df) - len(miss)} of {len(df)}" + (f"; missing {miss[:8]}" if miss else "")))

    zd = z[z.dma_code != "0"]
    dma = frame(zd.groupby("dma_code")); add_easi(dma, hh_dma, "DMAs"); add_k12(dma, k_dma, "DMAs"); dma = score(dma)
    zm = z[z.cbsa_code.isin(metros)]
    met = frame(zm.groupby("cbsa_code")); add_easi(met, hh_met, "metros"); add_k12(met, k_met, "metros"); met = score(met)
    cty = county_frame(z, frame); cty = score(cty, parts=COUNTY_PARTS, mask=county_mask(cty))
    stt = state_frame(z, frame); stt = score(stt, parts=COUNTY_PARTS, mask=state_mask(stt))
    us = frame([("us", z)])
    for s in SUBCATS: us[f"per100k@{s['id']}"] = us[f"est@{s['id']}"] / us.population * 1e5
    us["easi_hh"], us["easi_total"], us["easi_idx"] = us_hh, us_hh * us.households, 100.0
    us["easi_k12_hh"], us["easi_k12_total"], us["easi_k12_idx"] = k_us, k_us * us.households, 100.0
    r_ = dma.easi_total.sum() / sd.college_tuition_total.sum()
    rep.append(("EASI college tuition total, DMAs vs. EASI's own total", "PASS" if 0.95 <= r_ <= 1.05 else "FAIL", f"{r_:.1%} of EASI's ${sd.college_tuition_total.sum() / 1e9:,.1f}B"))

    # ---------------- Checks ----------------
    for name, df in (("DMA", dma), ("Metro", met)):
        sc = df[[f"score@{s['id']}" for s in SUBCATS]]
        bad = int(((sc < 0) | (sc > 100)).sum().sum())
        rep.append((f"{name} scores within 0–100", "PASS" if bad == 0 else "FAIL", f"{bad} out of range; {int(sc.notna().sum().sum()):,} scores computed, {int(sc.isna().sum().sum()):,} not computed (missing input)"))
    for s in SUBCATS:
        k = f"est@{s['id']}"
        tot_d, tot_z = dma[k].sum(), z.loc[z.dma_code != "0", k].sum()
        if s["id"] == "fouryear":
            rep.append(("DMA roll-up matches school list", "PASS" if tot_d == tot_z else "FAIL", f"DMAs {int(tot_d):,} vs schools {int(tot_z):,} (schools outside any DMA: {int(z.loc[z.dma_code == '0', k].sum())})"))
    for k, lo, hi in (("age15_24_share", .11, .16), ("hs_share", .20, .32), ("ba_share", .17, .26), ("somecol_share", .14, .25), ("unemp_rate", .03, .08)):
        v_ = us[k].iloc[0]
        rep.append((f"U.S. {DEMAND_LABELS.get(k, k).lower()}", "PASS" if lo <= v_ <= hi else "FAIL", f"{v_:.1%} (expected {lo:.0%}–{hi:.0%})"))

    county_checks(rep, cty, [x["id"] for x in SUBCATS])
    state_checks(rep, stt, [x["id"] for x in SUBCATS])
    failed = [r for r in rep if r[1] == "FAIL"]
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, "higher_ed_report.md"), "w") as f:
        f.write(f"# Education data check report\n\nBuilt {built}. Result: **{'FAILED' if failed else 'PASSED'}**\n\n| Check | Result | Detail |\n| --- | --- | --- |\n")
        for r in rep: f.write(f"| {r[0]} | {r[1]} | {r[2]} |\n")
    for r in rep: log(f"[{r[1]}] {r[0]}: {r[2]}")
    if failed: sys.exit("A check failed; the Education data was not updated. See higher-ed/data/higher_ed_report.md.")

    # ---------------- Write ----------------
    keep = COUNTS + RATES + ["density", "easi_hh", "easi_total", "easi_idx", "easi_k12_hh", "easi_k12_total", "easi_k12_idx"]
    per_sub = ["score", "demand", "category", "spend", "comp", "under", "est", "per100k"]
    SCORE_KEYS = ("score", "demand", "category", "spend", "comp", "est")
    INTS = COUNTS + ["easi_total", "easi_k12_total"]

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
                        x = clean(r[k]); v[k] = round(x, 3 if p == "score" else 2) if p in SCORE_KEYS and x is not None else x   # two decimals: ranks use the real value, so near-equal markets don't show as ties
            v = {k: x for k, x in v.items() if x is not None}
            out.append({"id": str(idx), "name": names(idx), "v": v, "f": flags_fn(idx, r) if flags_fn else []})
        return out

    dname = dma_list.set_index("dma_code").dma_name
    tidy = lambda n: re.sub(r"(, )([A-Za-z]{2})\b", lambda m: m.group(1) + m.group(2).upper(), str(n).title())
    mname = met_list.set_index("cbsa_code").cbsa_name

    def flags(idx, r):
        f = []
        if str(idx) == "804": f.append("Palm Springs boundary is provisional: 28 Coachella Valley ZIPs assigned by Adtaxi, pending a Nielsen check. EASI college tuition uses the Riverside–San Bernardino metro rate.")
        return f

    meta = {"built": built, "ipedsYear": y, "acsYears": aud["meta"]["acsYears"]}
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
            for c in COUNTS: f[c] = df[c]
            f["density"] = (df.households / df.land).where(df.land > 0)
            for k, (n, dn) in RATE_PARTS.items(): f[k] = (df[n] / df[dn]).where(df[dn] > 0)
            for c in EST: f[c] = df[c]
            # Mostly group quarters (dorms, bases, prisons): households under 15% of residents. Per-household rates
            # there rest on a handful of homes, so these ZIPs are shown but not ranked.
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
                for s in SUBCATS:
                    for p in ("category", "comp", "per100k"): row["v"].pop(f"{p}@{s['id']}", None)
            json.dump({"level": "zip", "parent": {"level": level, "id": code}, "rows": out},
                      open(os.path.join(folder, f"{code}.json"), "w"), separators=(",", ":"))
            nfiles += 1
    log(f"Wrote {len(dma)} DMAs, {len(met)} metros and {nfiles} ZIP files to {OUT}")


if __name__ == "__main__":
    main()
