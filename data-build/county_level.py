"""County level for the analyzer builds.

Counties are built from the same ZIP rows as DMAs and metros (each ZIP counts in its main county), so county numbers
follow the same sources and math as every other level. County Business Patterns counts are spread to ZIPs by
population share within each county, so a county's ZIPs add back up to its full Census count.

EASI spending is published only for DMAs and metros, so counties are scored without Category Spending: the score is
the weighted blend of the remaining parts (Consumer Demand, Spending Power, Competition), re-weighted to 100%.
Counties with fewer than MIN_COUNTY_POP residents are shown but not ranked (small counties have wide Census margins of error and few businesses, so their rates swing widely).
"""
import os

import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
MIN_COUNTY_POP = 10000
COUNTY_PARTS = ("demand", "spend", "comp")


def county_names():
    """fips -> 'Autauga County, AL'. Uses Census names from the boundary build; falls back to the geography table."""
    p = os.path.join(HERE, "geo", "county_names.csv")
    if os.path.exists(p):
        n = pd.read_csv(p, dtype={"fips": str})
        return dict(zip(n.fips.str.zfill(5), n.name))
    g = pd.read_csv(os.path.join(HERE, "geo", "county_geo.csv"), dtype={"county_fips": str})
    return {f: f"{str(c).title()}, {s}" for f, c, s in zip(g.county_fips, g.county, g.state)}


def county_frame(z, frame):
    """Roll ZIP rows up to counties with the build's own frame(). Drops EASI columns (not published by county)."""
    zc = z[z.county_fips.notna() & (z.county_fips.astype(str).str.len() == 5)]
    df = frame(zc.groupby("county_fips"))
    return df.drop(columns=[c for c in df.columns if str(c).startswith("easi_")])


def county_mask(df):
    return df.population >= MIN_COUNTY_POP


def county_checks(rep, df, subcat_ids):
    """Report rows: counties built, counties ranked, scores in range."""
    n, ranked = len(df), int(county_mask(df).sum())
    rep.append(("Counties built from ZIPs", "PASS" if n >= 3000 else "FAIL", f"{n:,} counties ({ranked:,} with {MIN_COUNTY_POP:,}+ residents are ranked)"))
    sc = df[[f"score@{i}" for i in subcat_ids if f"score@{i}" in df.columns]]
    bad = int(((sc < 0) | (sc > 100)).sum().sum())
    rep.append(("County scores within 0–100", "PASS" if bad == 0 else "FAIL",
                f"{bad} out of range; {int(sc.notna().sum().sum()):,} scores computed"))


def county_flag(r):
    if r.get("population", 0) < MIN_COUNTY_POP:
        return [f"Fewer than {MIN_COUNTY_POP:,} residents, so this county isn't ranked."]
    return []


def mark_unranked(rows_out, df):
    """Sets the engine's 'not ranked' marker on small counties."""
    small = set(df.index[~county_mask(df)].astype(str))
    for row in rows_out:
        if row["id"] in small: row["u"] = 1
    return rows_out


# ---------------- States (Dec 2026) ----------------
# Built the same way as counties: the build's own frame() over every ZIP in the state (each ZIP counts in the state of its
# main county), scored with the county parts (EASI isn't published by state), each a percentile among the 50 states and DC.
STATE_NAMES = {
    "01": "Alabama", "02": "Alaska", "04": "Arizona", "05": "Arkansas", "06": "California", "08": "Colorado", "09": "Connecticut",
    "10": "Delaware", "11": "District of Columbia", "12": "Florida", "13": "Georgia", "15": "Hawaii", "16": "Idaho", "17": "Illinois",
    "18": "Indiana", "19": "Iowa", "20": "Kansas", "21": "Kentucky", "22": "Louisiana", "23": "Maine", "24": "Maryland",
    "25": "Massachusetts", "26": "Michigan", "27": "Minnesota", "28": "Mississippi", "29": "Missouri", "30": "Montana",
    "31": "Nebraska", "32": "Nevada", "33": "New Hampshire", "34": "New Jersey", "35": "New Mexico", "36": "New York",
    "37": "North Carolina", "38": "North Dakota", "39": "Ohio", "40": "Oklahoma", "41": "Oregon", "42": "Pennsylvania",
    "44": "Rhode Island", "45": "South Carolina", "46": "South Dakota", "47": "Tennessee", "48": "Texas", "49": "Utah",
    "50": "Vermont", "51": "Virginia", "53": "Washington", "54": "West Virginia", "55": "Wisconsin", "56": "Wyoming"}


def state_zips(z):
    """ZIP rows with a state_fips column, limited to the 50 states and DC."""
    zc = z[z.county_fips.notna() & (z.county_fips.astype(str).str.len() == 5)].copy()
    zc["state_fips"] = zc.county_fips.astype(str).str[:2]
    return zc[zc.state_fips.isin(STATE_NAMES)]


def state_frame(z, frame):
    """Roll ZIP rows up to states with the build's own frame(). Drops EASI columns (not published by state)."""
    df = frame(state_zips(z).groupby("state_fips"))
    return df.drop(columns=[c for c in df.columns if str(c).startswith("easi_")])


def state_mask(df):
    return pd.Series(True, index=df.index)


def state_checks(rep, df, subcat_ids):
    n = len(df)
    rep.append(("States built from ZIPs", "PASS" if n == len(STATE_NAMES) else "FAIL", f"{n} of {len(STATE_NAMES)} (50 states and DC)"))
    sc = df[[f"score@{i}" for i in subcat_ids if f"score@{i}" in df.columns]]
    bad = int(((sc < 0) | (sc > 100)).sum().sum())
    rep.append(("State scores within 0–100", "PASS" if bad == 0 else "FAIL", f"{bad} out of range; {int(sc.notna().sum().sum()):,} scores computed"))


# ---------------- DMA and metro parts inside each state (Dec 2026) ----------------
# A DMA or metro that crosses a state line is cut down to its ZIPs in that state, built with the build's own frame() and
# scored among the DMA (or metro) parts in the same state. Parts entirely inside one state are the whole market.
def state_pieces(zd, zm, frame, score_fn):
    """Yields (state, level, scored frame, set of ids that are only partly in the state)."""
    for lv, src, col in (("dma", zd, "dma_code"), ("metro", zm, "cbsa_code")):
        sz = state_zips(src)
        whole = src.groupby(col).size()
        for st, g in sz.groupby("state_fips"):
            df = score_fn(frame(g.groupby(col)))
            df = df.drop(columns=[c for c in df.columns if str(c).startswith("easi_")])
            cnt = g.groupby(col).size()
            partial = {str(i) for i in cnt.index if cnt[i] < whole.get(i, 0)}
            yield st, lv, df, partial


def piece_mask(df):
    return df.population >= MIN_COUNTY_POP


def piece_name(name, partial, st):
    return f"{name} ({STATE_NAMES[st]} part)" if partial else name


def piece_rows(rows_out, df, partial, st, lv):
    """Flags the parts and marks small ones not ranked (the same 10,000-resident floor as counties)."""
    small = set(df.index[~piece_mask(df)].astype(str))
    noun = "DMA" if lv == "dma" else "metro"
    for row in rows_out:
        if row["id"] in partial:
            row["t"] = f"{STATE_NAMES[st]} part"
            row["f"] = [f"Only the part of this {noun} inside {STATE_NAMES[st]}: its figures are built from that part's ZIPs and ranked against the other {noun}s in the state."] + row.get("f", [])
        if row["id"] in small:
            row["u"] = 1
            row["f"] = row.get("f", []) + [f"Fewer than {MIN_COUNTY_POP:,} residents in {STATE_NAMES[st]}, so this part isn't ranked."]
    return rows_out
