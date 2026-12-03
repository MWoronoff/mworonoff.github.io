/* Sign-in gate, visit log and Admin button for the Adtaxi Market Analyzers.
   - Sign-in: a visitor enters name, company and email on /analyzers/signin.html; this check sends anyone without a
     recent sign-in there first, then back to the page they asked for. A deterrent only: a static site can't truly
     restrict access, and data files and PDFs stay reachable by direct address.
   - Visit log: when LOG_URL is set, each page view and a check-in every 60 seconds while the page is on screen go
     to the Google Apps Script logger (data-build/admin/Logger.gs), which writes them to a private Google Sheet.
   - Sign-in is limited to the company email domains in DOMAINS.
   - Admin: an "Admin" button after Digital | Digital & Print, shown only to the ADMIN_USERS. It opens the activity report
     (data-build/admin/Report.gs), which only people the Sheet is shared with can see.
   Remove this script (one line in each page's <head>) when the site moves behind the company server's sign-in. */
(function () {
  var KEY = "az-signin3", DAYS = 30, SIGNIN = "/analyzers/signin.html";
  var LOG_URL = "https://script.google.com/macros/s/AKfycbxaXaYEUDDiv2eYXKOHNAVel3L8OXYhNtWAUdTgksNfNTLI9R_tk-dfI52HDcOemQY28g/exec";      // Apps Script logger web app URL (Execute as me, Anyone)
  var REPORT_URL = "https://script.google.com/a/macros/adtaxi.com/s/AKfycbwoStf-DSZL1OpAV8mLkSmfq5fiy4CLo1CREWKS92Fl2wR-xky0oBdo9AqV5I_r38fEdg/exec";   // Apps Script report web app URL (Execute as user accessing)
  // Company email domains allowed to sign in (from MNG_Email_Domains.xlsx, Dec. 2026). Shared with the sign-in page.
  var DOMAINS = ["21st-centurymedia.com", "adtaxi.com", "advocate-news.com", "aldenglobal.com", "bayareanewsgroup.com", "bostonherald.com", "broomfieldenterprise.com", "canoncitydailyrecord.com", "chicagomag.com", "chicagotribune.com", "chicoer.com", "chroniclet.com", "citizensvoice.com", "coloradohometownweekly.com", "courant.com", "dailybreeze.com", "dailybulletin.com", "dailycamera.com", "dailydemocrat.com", "dailyfreeman.com", "dailylocal.com", "dailynews.com", "dailypress.com", "dailytribune.com", "delcotimes.com", "denverpost.com", "digitalfirstmedia.com", "eastbaytimes.com", "eptrail.com", "fortmorgantimes.com", "greeleytribune.com", "journal-advocate.com", "lajollalight.com", "lamarledger.com", "lowellsun.com", "macombdaily.com", "marinij.com", "mcall.com", "medianewsgroup.com", "medina-gazette.com", "mercurynews.com", "milocalmedia.com", "montereyherald.com", "montgomerynews.com", "morningjournal.com", "morningsun.net", "nashobavalleyvoice.com", "news-herald.com", "nydailynews.com", "ocregister.com", "oneidadispatch.com", "orlandosentinel.com", "orovillemr.com", "paradisepost.com", "parkrecord.com", "pasadenastarnews.com", "pe.com", "petaluma360.com", "pilotonline.com", "pioneerpress.com", "pottsmerc.com", "prairiemountainmedia.com", "pressdemocrat.com", "presstelegram.com", "readingeagle.com", "record-bee.com", "redbluffdailynews.com", "redlandsdailyfacts.com", "reporterherald.com", "republicanherald.com", "sandiegouniontribune.com", "santacruzsentinel.com", "saratogian.com", "sbsun.com", "scng.com", "sduniontribune.com", "sentinelandenterprise.com", "sgvtribune.com", "sonomanews.com", "standardspeaker.com", "sunsentinel.com", "thenewsherald.com", "theoaklandpress.com", "thereporter.com", "thereporteronline.com", "thetimes-tribune.com", "times-standard.com", "timescall.com", "timesherald.com", "timesheraldonline.com", "timesshamrock.com", "trentonian.com", "tribpub.com", "tribunecontentagency.com", "troyrecord.com", "twincities.com", "ukiahdailyjournal.com", "vagazette.com", "voicenews.com", "whittierdailynews.com", "willitsnews.com"];
  window.AZ_DOMAINS = DOMAINS;
  window.AZ_ALLOWED = function (email) { var m = /^[^\s@]+@([^\s@]+)$/.exec(String(email || "").trim().toLowerCase()); return !!m && DOMAINS.indexOf(m[1]) >= 0; };
  // Admins: the Admin button shows only when one of these people is signed in
  var ADMIN_USERS = ["mworonoff", "jflanagan"];
  if (location.pathname === SIGNIN) return;   // the sign-in page loads this file only for the domain list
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
  if (!(s && s.t && s.name && Date.now() - s.t < DAYS * 864e5 && window.AZ_ALLOWED(s.email))) {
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

  // ---------- Admin button (admins only) ----------
  var em = String(s.email || "").trim().toLowerCase();
  var isAdmin = window.AZ_ALLOWED(em) && ADMIN_USERS.indexOf(em.split("@")[0]) >= 0;
  function addAdmin(sw) {
    if (sw.querySelector(".az-admin-btn")) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "az-admin-btn"; b.setAttribute("aria-pressed", "false"); b.title = "Site activity report";
    b.textContent = "Admin";
    b.addEventListener("click", function (ev) { ev.stopPropagation(); if (REPORT_URL) window.open(REPORT_URL, "_blank", "noopener"); });
    sw.appendChild(b);
  }
  function scan() { if (!isAdmin) return; document.querySelectorAll(".viewswitch, .az-viewswitch").forEach(addAdmin); }
  var pend = 0;
  function soon() { if (!pend) pend = setTimeout(function () { pend = 0; scan(); }, 300); }
  function start() {
    scan();
    try { new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
