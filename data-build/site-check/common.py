import re, json, os
SIGN_T = "(()=>{const r=JSON.stringify({name:'Alex Rivera',company:'%s',email:'%s',t:Date.now(),last:Date.now()});localStorage.setItem('az-signin3',r);document.cookie='az-signin3='+encodeURIComponent(r)+'; path=/'})()"
def sign(email="alex@adtaxi.com", company="Adtaxi"): return SIGN_T % (company, email)
IGN = re.compile(r"ERR_TUNNEL|ERR_CONNECTION|google|gstatic|net::ERR|favicon|Failed to load resource", re.I)
BAD = re.compile(r"\bundefined\b|\bNaN\b|\[object Object\]|Infinity")
def attach(pg, log):
    pg.on("pageerror", lambda e: log.append(("pageerror", str(e)[:300])))
    pg.on("console", lambda m: log.append(("console", m.text[:300])) if m.type == "error" and not IGN.search(m.text) else None)
def body_issues(pg):
    t = pg.evaluate("document.body ? document.body.innerText : ''")
    out = []
    if re.search(r"Loading (the|data|map)|Loading…\s*$", t[:400]): out.append("still loading")
    for m in BAD.finditer(t):
        s = t[max(0, m.start()-60): m.end()+40].replace("\n", " ")
        out.append("text: …" + s + "…")
        if len(out) > 4: break
    return out, t
