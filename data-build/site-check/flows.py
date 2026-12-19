import sys, json, os, subprocess, time
from playwright.sync_api import sync_playwright
from common import *
BASE = "http://localhost:8770/"; OUT = "/home/claude/review/out"; os.makedirs(OUT, exist_ok=True)
AN = sys.argv[1].split(","); EM = os.environ.get("EM", "alex@adtaxi.com"); TAG = os.environ.get("TAG", "a")
VAL = "/root/.claude/skills/synced/82e2c1fd-0259-4d52-84e0-2c4dc2563349_a4bb701d-8735-40d9-adfe-7e30e00c4b5f/pptx/scripts/office/validate.py"
LEVELS = ["", "#level=dma", "#level=metro", "#level=county&in=dma:751", "#level=zip&in=dma:751", "#level=zip&in=metro:19740", "#level=state", "#level=dma&in=state:17", "#level=county&in=dma:609&via=state:17", "#level=zip&in=dma:609&via=state:17", "#level=dma&in=state:17&whole=1", "#level=radius&zip=80202&r=10"]
res = []
def rec(a, view, step, ok, note=""):
    res.append({"an": a, "view": view, "step": step, "ok": ok, "note": note}); print(("ok   " if ok else "FAIL ") + a, view, step, note[:220], flush=True)
def dl(pg, click, name, timeout=120000):
    with pg.expect_download(timeout=timeout) as d: click()
    p = os.path.join(OUT, name + os.path.splitext(d.value.suggested_filename)[1]); d.value.save_as(p); return p, d.value.suggested_filename
with sync_playwright() as P:
    b = P.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for a in AN:
        for view in ["digital", "print"]:
            c = b.new_context(viewport={"width": 1440, "height": 1000}, accept_downloads=True); c.add_init_script(sign(EM)); pg = c.new_page(); log = []; attach(pg, log)
            pg.on("popup", lambda p: p.close())
            for h in LEVELS:
                log.clear()
                try:
                    pg.goto(BASE + a + "/index.html?view=" + view + h); pg.reload(); pg.wait_for_timeout(8000)
                    iss, t = body_issues(pg)
                    pg.screenshot(path=f"shots/{TAG}-{a}-{view}-{(h or '#us')[1:].replace('&','_').replace(':','-').replace('=','-')}.png")
                    rec(a, view, "level " + (h or "us"), not log and not iss, "; ".join([x[1] for x in log][:2] + iss[:2]))
                except Exception as e: rec(a, view, "level " + (h or "us"), False, "exception " + str(e)[:150])
            # Trade area exports
            try:
                log.clear()
                exp = pg.locator(".az-export button:text-is('Export \u25be'):visible").last
                exp.click(); pg.wait_for_timeout(400)
                items = pg.locator(".az-export-menu:visible button b").all_inner_texts()
                p, fn = dl(pg, lambda: pg.locator(".az-export-menu:visible button:has(b:text-is('Leave-behind (PowerPoint)'))").click(), f"{TAG}-{a}-{view}-leave")
                v = subprocess.run(["python3", VAL, p], capture_output=True, text=True).stdout.strip().splitlines()[-1]
                rec(a, view, "leave-behind pptx", "PASSED" in v and not log, fn + " " + v + " " + "; ".join(x[1] for x in log[:2]))
                exp.click(); pg.wait_for_timeout(300)
                p, fn = dl(pg, lambda: pg.locator(".az-export-menu:visible button:has(b:text-is('ZIP list (CSV)'))").click(), f"{TAG}-{a}-{view}-zips")
                n = sum(1 for _ in open(p)); rec(a, view, "zip csv", n > 3, f"{fn} {n} lines")
            except Exception as e: rec(a, view, "exports", False, "exception " + str(e)[:200])
            # Plan and proposal
            try:
                log.clear()
                pg.locator("button:text-is('Plan'):visible").first.click(); pg.wait_for_timeout(3000)
                bd = pg.locator(".rz-budget").first
                if not bd.evaluate("e=>e.open"): bd.locator("summary").click(); pg.wait_for_timeout(800)
                sel = bd.locator("label:has-text('Media strategy') select"); opts = sel.locator("option").all_inner_texts()
                sel.select_option(index=1 if len(opts) > 1 else 0); pg.wait_for_timeout(800)
                amt = pg.get_by_role("textbox", name="Monthly budget"); amt.fill("10000"); amt.press("Tab"); pg.wait_for_timeout(1500)
                iss, t = body_issues(pg); pg.screenshot(path=f"shots/{TAG}-{a}-{view}-plan.png", full_page=False)
                rec(a, view, "plan", not log and not iss, "; ".join([x[1] for x in log][:2] + iss[:2]))
                pg.locator(".rz-budget button:text-is('Build proposal')").click(); pg.wait_for_timeout(600)
                pg.locator(".rz-proposal input").first.fill("Test Client Co")
                for fmt in ["pptx", "pdf"]:
                    log.clear()
                    pg.locator(f".rz-proposal [data-fmt='{fmt}']").click(); pg.wait_for_timeout(300)
                    p, fn = dl(pg, lambda: pg.locator(".rz-proposal button.az-btn.primary").first.click(), f"{TAG}-{a}-{view}-proposal")
                    note = fn
                    if fmt == "pptx":
                        v = subprocess.run(["python3", VAL, p], capture_output=True, text=True).stdout.strip().splitlines()[-1]; note += " " + v; ok = "PASSED" in v
                    else:
                        tx = subprocess.run(["pdftotext", p, "-"], capture_output=True, text=True).stdout; ok = len(tx) > 200 and not BAD.search(tx)
                        if BAD.search(tx): note += " BAD TEXT: " + tx[max(0, BAD.search(tx).start()-60):BAD.search(tx).end()+30].replace("\n", " ")
                    rec(a, view, "proposal " + fmt, ok and not log, note + " " + "; ".join(x[1] for x in log[:2]))
                if os.environ.get("FULL"):
                    log.clear()
                    if pg.locator(".rz-fullpres:visible").count():
                        pg.locator(".rz-fullpres button:text-is('Full presentation')").click(); pg.wait_for_timeout(6000)
                        n = pg.locator(".fp-tile").count()
                        pg.locator(".fp-go").click(); pg.wait_for_timeout(300)
                        p, fn = dl(pg, lambda: pg.locator(".dlm-menu:visible button:has(b:text-is('PDF'))").click(), f"{TAG}-{a}-{view}-full", 240000)
                        tx = subprocess.run(["pdftotext", p, "-"], capture_output=True, text=True).stdout; m = BAD.search(tx)
                        pages = subprocess.run(["pdfinfo", p], capture_output=True, text=True).stdout
                        rec(a, view, "full presentation pdf", not m and not log, f"{n} slides; " + [l for l in pages.splitlines() if l.startswith('Pages')][0] + ("; BAD TEXT: " + tx[max(0, m.start()-60):m.end()+30].replace("\n", " ") if m else "") + " " + "; ".join(x[1] for x in log[:2]))
                        pg.keyboard.press("Escape")
                    else: rec(a, view, "full presentation", True, "box hidden")
            except Exception as e: rec(a, view, "plan/proposal", False, "exception " + str(e)[:200] + " | " + "; ".join(x[1] for x in log[:2]))
            c.close()
    b.close()
json.dump(res, open(f"flows-{TAG}-{AN[0]}.json", "w"), indent=1)
