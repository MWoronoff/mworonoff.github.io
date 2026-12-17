import sys, json
from playwright.sync_api import sync_playwright
from common import *
BASE = sys.argv[1]
PAGES = ["analyzers/index.html","analyzers/library.html","analyzers/guide.html","analyzers/newspaper-snapshot.html","analyzers/signin.html","analyzers/redesign.html",
 "radius/index.html","TV/index.html","TV/snapshot.html","media-mix/index.html","crm-analyzer/index.html","zip-analyzer/index.html","home-services/weather-outlook.html","financial/redesign.html"]
AN = ["apartment-analyzer","auto","ecommerce","financial","franchise","furniture-analyzer","healthcare","higher-ed","home-services","legal","restaurants","travel"]
URLS = []
for p in PAGES: URLS += [p, p + "?view=print"] if p.startswith(("radius","analyzers/index","TV/index","media-mix")) else [p]
for a in AN: URLS += [a + "/index.html?view=digital", a + "/index.html?view=print", a + "/radius.html"]
res = {}
with sync_playwright() as P:
    b = P.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for u in URLS:
        c = b.new_context(viewport={"width": 1400, "height": 950}); c.add_init_script(sign()); pg = c.new_page(); log = []; attach(pg, log)
        try:
            pg.goto(BASE + u, timeout=30000); pg.wait_for_timeout(9000)
            iss, t = body_issues(pg)
            pg.screenshot(path="shots/load-" + u.replace("/", "_").replace("?", "_") + ".png")
        except Exception as e: iss = ["goto failed: " + str(e)[:150]]; t = ""
        errs = [x for x in log]
        res[u] = {"errors": errs, "issues": iss, "chars": len(t)}
        print(("FAIL " if errs or iss else "ok   ") + u, errs[:3], iss[:3], flush=True)
        c.close()
    b.close()
json.dump(res, open("load.json", "w"), indent=1)
