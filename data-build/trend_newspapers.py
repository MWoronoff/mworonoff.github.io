"""Bring NMS circulation (by ZIP) forward to the latest month in the Daily Pub Data Log, paper by paper:
each paper's ZIP, county, metro and DMA copies are multiplied by its own change in the log from its NMS month to October 2026
(Sunday by the Sunday total, other days by the daily total). Papers the log doesn't cover keep their NMS figures."""
import csv, json, sys
LOG, NEWS = sys.argv[1], sys.argv[2]
rows = list(csv.reader(open(LOG, encoding="utf-8", errors="replace"), delimiter="\t"))
hdr = rows[7]; months = {c.strip(): j for j, c in enumerate(hdr) if c.strip()[:3] in ("Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec") and c.strip()[-4:].isdigit()}
num = lambda s: float(s.replace(",", "")) if s and s.replace(",", "").replace(".", "").isdigit() else None
LOGV = {}
for r in rows[9:200]:
    if r and r[0].strip() and r[0].strip() not in LOGV:
        LOGV[r[0].strip()] = {m: (num(r[j + 1]) if j + 1 < len(r) else None, num(r[j + 2]) if j + 2 < len(r) else None) for m, j in months.items()}
latest = max((m for m in months if any(v[m][0] for v in LOGV.values())), key=lambda m: (int(m[-4:]), ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].index(m[:3])))
MAP = {"Daily Breeze": "Daily Breeze", "Daily Bulletin": "Inland Valley", "Los Angeles Daily News": "LA Daily News", "Orange County Register": "Orange County ORB",
  "Press-Enterprise": "Riverside", "Press-Telegram": "LB Press Tel", "San Gabriel Valley Tribune": "San Gabriel", "The Sun (San Bernardino)": "San Bernar",
  "The San Diego Union-Tribune": "SDUT", "The Mercury News": "San Jose", "East Bay Times": "East Bay", "Marin Independent Journal": "Marin", "Santa Cruz Sentinel": "Santa Cruz",
  "The Reporter (Vacaville)": "Vacaville", "Times-Herald (Vallejo)": "Vallejo", "The Denver Post": "Denver", "Daily Camera": "Boulder Daily", "Greeley Tribune": "Greeley",
  "Reporter-Herald": "Loveland", "Times-Call": "Longmont", "Hartford Courant": "Hartford Courant", "Orlando Sentinel": "Orlando Sentinel", "South Florida Sun-Sentinel": "Sun Sentinel",
  "Chicago Tribune": "Chicago Tribune", "Daily Southtown": "Daily Southtown", "The Beacon-News": "Beacon News", "Post-Tribune": "Gary Post", "Lake County News-Sun": "Waukegan News",
  "Naperville Sun": "Naperville Sun", "The Courier-News": "Elgin Courier", "Boston Herald": "Boston Daily", "Sentinel & Enterprise": "Fitchburg", "The Sun (Lowell)": "Lowell Sun",
  "The Macomb Daily": "Macomb Daily", "The Oakland Press": "Daily Oakland", "The News-Herald (Southgate)": "Southgate", "St. Paul Pioneer Press": "St Paul", "Trentonian": "The Trentonian",
  "Daily Freeman": "Kingston", "Saratogian": "Saratoga", "The Oneida Daily Dispatch": "Oneida", "The Record": "Troy", "The Morning Journal": "Lorain", "The News-Herald (Willoughby)": "Lake County",
  "Daily Local News": "West Chester", "Delaware County Daily Times": "DELCO", "Reading Eagle": "Reading", "Republican Herald": "Pottsville", "Standard Speaker": "Hazleton",
  "The Citizens' Voice": "Wilkes", "The Mercury": "Pottstown", "The Morning Call": "Morning Call", "The Times-Tribune": "Scranton Times", "Daily Press": "Hampton Roads", "Virginian-Pilot": "Virgina Pilot"}
MON = {"06": "Jun", "09": "Sep", "03": "Mar", "12": "Dec"}
D = json.load(open(NEWS)); report = []
for idx, p in enumerate(D["papers"]):
    lab = MAP.get(p["name"]); p.pop("trend", None)
    if not lab or lab not in LOGV: report.append((p["name"], p["asOf"], None)); continue
    m0 = MON[p["asOf"][5:7]] + " " + p["asOf"][:4]; v0, v1 = LOGV[lab].get(m0), LOGV[lab].get(latest)
    if not v0 or not v1 or not v0[0] or not v1[0]: report.append((p["name"], p["asOf"], None)); continue
    rd = v1[0] / v0[0]; rs = v1[1] / v0[1] if v0[1] and v1[1] else rd
    if m0 == latest: report.append((p["name"], p["asOf"], "already latest")); continue
    f = [rs if d == "Sun" else rd for d in p["days"]]
    for lv in ("zip", "county", "metro", "dma"):
        for area in D[lv].values():
            v = area.get(str(idx))
            if v: area[str(idx)] = [round(x * f[i]) if i < len(f) and x is not None else x for i, x in enumerate(v)]
    p["off"] = {d: round(x * (rs if d == "Sun" else rd)) for d, x in p["off"].items()}
    p["trend"] = {"to": latest, "from": m0, "sun": round(rs, 4), "daily": round(rd, 4), "source": "Daily Pub Data Log"}
    report.append((p["name"], p["asOf"], "%s: daily %+.1f%%, Sunday %+.1f%%" % (latest, (rd - 1) * 100, (rs - 1) * 100)))
D["meta"]["trended"] = {"to": latest, "source": "Daily Pub Data Log (monthly circulation by paper)", "papers": sum(1 for p in D["papers"] if p.get("trend"))}
json.dump(D, open(NEWS, "w"), separators=(",", ":"))
print("latest month:", latest)
for r in report: print(r)
