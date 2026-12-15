"""Households with an internet subscription by ZIP (Census ACS 5-year, table B28002), for the
Digital & Print view's Web: Adtaxi choice. Adtaxi reaches 97% of online U.S. adults, so its
household reach in a trade area is shown as the area's households with an internet subscription.

Reads  data-build/master/zip_acs.csv.gz (B28002_E001 households, B28002_E002 with an internet subscription)
Writes shared/media/internet.json  {"asOf", "source", "us", "zip": {"ZIP": households with internet}}
"""
import json, os
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "master", "zip_acs.csv.gz")
OUT = os.path.join(HERE, "..", "shared", "media", "internet.json")
FACTS = os.path.join(HERE, "master", "source_facts.json")

d = pd.read_csv(SRC, dtype={"zip": str}, usecols=["zip", "B28002_E001", "B28002_E002"])
hh = pd.to_numeric(d.B28002_E001, errors="coerce").fillna(0)
net = pd.to_numeric(d.B28002_E002, errors="coerce").fillna(0)
release = json.load(open(FACTS))["facts"]["acs"]["release"]
us = float(net.sum() / hh.sum())
assert 0.85 < us < 0.97, us                      # national share should sit near 90-92%
assert (net <= hh).all()
out = {"asOf": release, "source": "Census ACS B28002, households with an internet subscription",
       "us": round(us, 4), "zip": {z: int(v) for z, v in zip(d.zip, net) if v > 0}}
json.dump(out, open(OUT, "w"), separators=(",", ":"))
print("ZIPs", len(out["zip"]), "U.S. share", round(us * 100, 1), "%", "bytes", os.path.getsize(OUT))
