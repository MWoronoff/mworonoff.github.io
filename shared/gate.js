/* Sign-in gate, visit log and Admin button for the Adtaxi Market Analyzers.
   - Sign-in: a visitor enters name, company and email on /analyzers/signin.html; this check sends anyone without a
     recent sign-in there first, then back to the page they asked for. A deterrent only: a static site can't truly
     restrict access, and data files and PDFs stay reachable by direct address.
   - Visit log: when LOG_URL is set, each page view and a check-in every 60 seconds while the page is on screen go
     to the Google Apps Script logger (data-build/admin/Logger.gs), which writes them to a private Google Sheet.
   - Admin: an "Admin" button after Digital | Digital & Print. The listed emails open the activity report
     (data-build/admin/Report.gs), which only people the Sheet is shared with can see.
   Remove this script (one line in each page's <head>) when the site moves behind the company server's sign-in. */
(function () {
  var KEY = "az-signin3", DAYS = 30, SIGNIN = "/analyzers/signin.html";
  var LOG_URL = "https://script.google.com/macros/s/AKfycbxaXaYEUDDiv2eYXKOHNAVel3L8OXYhNtWAUdTgksNfNTLI9R_tk-dfI52HDcOemQY28g/exec";      // Apps Script logger web app URL (Execute as me, Anyone)
  var REPORT_URL = "https://script.google.com/a/macros/adtaxi.com/s/AKfycbwoStf-DSZL1OpAV8mLkSmfq5fiy4CLo1CREWKS92Fl2wR-xky0oBdo9AqV5I_r38fEdg/exec";   // Apps Script report web app URL (Execute as user accessing)
  var ADMINS = ["mworonoff@adtaxi.com", "jflanagan@adtaxi.com"];
  var IDLE_MIN = 30, PING_S = 60;

  function read() {
    try { var v = localStorage.getItem(KEY); if (v) return JSON.parse(v); } catch (e) {}
    try {
      var m = document.cookie.match(/(?:^|; )az-signin3=([^;]*)/);
      if (m) return JSON.parse(decodeURIComponent(m[1]));
    } catch (e) {}
    return null;
  }

  window.AdtaxiSignOut = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    document.cookie = "az-signin3=; path=/; max-age=0; samesite=lax";
    location.href = SIGNIN;
  };

  var s = read();
  if (!(s && s.t && s.name && Date.now() - s.t < DAYS * 864e5)) {
    document.documentElement.style.visibility = "hidden";
    location.replace(SIGNIN + "?next=" + encodeURIComponent(location.pathname + location.search + location.hash));
    return;
  }

  // ---------- Visit log ----------
  // A visit is one stretch of use; a new one starts after 30 minutes without activity (kept per browser)
  function visitId() {
    var now = Date.now(), v = null;
    try { v = JSON.parse(localStorage.getItem("az-visit") || "null"); } catch (e) {}
    if (!v || !v.id || now - v.last > IDLE_MIN * 60000) v = { id: now.toString(36) + Math.random().toString(36).slice(2, 8), last: now };
    v.last = now;
    try { localStorage.setItem("az-visit", JSON.stringify(v)); } catch (e) {}
    return v.id;
  }
  try { localStorage.removeItem("az-view"); } catch (e) {}   // the view used to be kept between visits; now each visit opens in Digital
  function viewMode() {
    var q = /[?&]view=(print|digital)\b/.exec(location.search);
    try { return q ? q[1] : (sessionStorage.getItem("az-view") || "digital"); } catch (e) { return "digital"; }
  }
  function send(d) {
    if (!LOG_URL) return;
    d.e = s.email; d.n = s.name; d.c = s.company;
    var body = JSON.stringify(d);
    try { if (navigator.sendBeacon && navigator.sendBeacon(LOG_URL, new Blob([body], { type: "text/plain;charset=utf-8" }))) return; } catch (e) {}
    try { fetch(LOG_URL, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: body }); } catch (e) {}
  }
  if (LOG_URL) {
    var shown = 0, since = document.visibilityState === "visible" ? Date.now() : 0;
    var flush = function (force) {
      if (since) { shown += (Date.now() - since) / 1000; since = document.visibilityState === "visible" ? Date.now() : 0; }
      if (shown >= PING_S || (force && shown >= 5)) { send({ t: "ping", v: visitId(), s: Math.round(shown) }); shown = 0; }
    };
    send({ t: "view", v: visitId(), p: location.pathname + location.search, m: viewMode() });
    setInterval(function () { if (document.visibilityState === "visible") flush(false); }, PING_S * 1000);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") { since = Date.now(); visitId(); } else flush(true);
    });
    window.addEventListener("pagehide", function () { flush(true); });
  }

  // ---------- Admin button ----------
  function addAdmin(sw) {
    if (sw.querySelector(".az-admin-btn")) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "az-admin-btn"; b.setAttribute("aria-pressed", "false"); b.title = "Site activity report (admins only)";
    b.textContent = "Admin";
    b.addEventListener("click", function (ev) { ev.stopPropagation(); openAdmin(); });
    sw.appendChild(b);
  }
  function openAdmin() {
    if (document.getElementById("az-admin")) return;
    var css = "#az-admin{position:fixed;inset:0;background:rgba(10,24,40,.55);display:grid;place-items:center;z-index:10000;font:15px/1.45 Inter,'Segoe UI',Arial,sans-serif}" +
      "#az-admin form{background:#fff;color:#182432;border-radius:12px;padding:26px 26px 22px;width:min(400px,92vw);box-shadow:0 20px 50px rgba(0,0,0,.35)}" +
      "#az-admin h2{margin:0 0 6px;font-size:20px;color:#0f2742}#az-admin p{margin:0 0 16px;color:#5a6d81;font-size:14px}" +
      "#az-admin label{display:block;font-weight:600;font-size:14px;margin:0 0 6px}" +
      "#az-admin input{width:100%;box-sizing:border-box;font:inherit;padding:11px 12px;border:1px solid #b9c6d3;border-radius:8px}" +
      "#az-admin .err{min-height:20px;color:#b3261e;font-size:13px;margin:8px 0}" +
      "#az-admin .row{display:flex;gap:10px;justify-content:flex-end}" +
      "#az-admin button{font:600 14px Inter,Arial,sans-serif;border-radius:8px;padding:10px 16px;cursor:pointer;border:1px solid #c9d3dd;background:#fff;color:#0f2742}" +
      "#az-admin button[type=submit]{background:#0f7e70;border-color:#0f7e70;color:#fff}";
    var wrap = document.createElement("div"); wrap.id = "az-admin";
    wrap.innerHTML = "<style>" + css + "</style><form novalidate><h2>Admin</h2><p>Site activity report: users, visits and time on site.</p>" +
      '<label for="az-admin-email">Admin email</label><input id="az-admin-email" type="email" autocomplete="email" autocapitalize="off" spellcheck="false">' +
      '<div class="err" role="alert"></div><div class="row"><button type="button" class="cancel">Cancel</button><button type="submit">Open report</button></div></form>';
    document.body.appendChild(wrap);
    var f = wrap.querySelector("form"), inp = wrap.querySelector("input"), err = wrap.querySelector(".err");
    var close = function () { wrap.remove(); };
    wrap.querySelector(".cancel").onclick = close;
    wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
    document.addEventListener("keydown", function k(e) { if (e.key === "Escape") { close(); document.removeEventListener("keydown", k); } });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var em = inp.value.trim().toLowerCase();
      if (ADMINS.indexOf(em) < 0) { err.textContent = "This email doesn't have admin access."; inp.focus(); return; }
      if (!REPORT_URL) { err.textContent = "The activity report isn't connected yet."; return; }
      window.open(REPORT_URL, "_blank", "noopener"); close();
    });
    setTimeout(function () { inp.focus(); }, 0);
  }
  function scan() { document.querySelectorAll(".viewswitch, .az-viewswitch").forEach(addAdmin); }
  var pend = 0;
  function soon() { if (!pend) pend = setTimeout(function () { pend = 0; scan(); }, 300); }
  function start() {
    scan();
    try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
