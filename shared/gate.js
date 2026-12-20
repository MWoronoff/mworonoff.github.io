/* Sign-in gate, visit log, Admin button and "Powered by adtaxi" footer for MAPPi (the Adtaxi Market Analyzers).
   - Sign-in: a visitor enters name, company and email on /analyzers/signin.html; this check sends anyone without a
     recent sign-in there first, then back to the page they asked for. A deterrent only: a static site can't truly
     restrict access, and data files and PDFs stay reachable by direct address.
   - Visit log: when LOG_URL is set, each page view and a check-in every 60 seconds while the page is on screen go
     to the Google Apps Script logger (data-build/admin/Logger.gs), which writes them to a private Google Sheet.
   - Sign-in is limited to the company email domains in DOMAINS.
   - Admin: an "Admin" button after Digital | Print & Digital, shown only to the ADMIN_USERS. It opens the activity report
     (data-build/admin/Report.gs), which only people the Sheet is shared with can see.
   Remove this script (one line in each page's <head>) when the site moves behind the company server's sign-in. */
(function () {
  var KEY = "az-signin3", DAYS = 30, SIGNIN = "/analyzers/signin.html";
  var LOG_URL = "https://script.google.com/macros/s/AKfycbxaXaYEUDDiv2eYXKOHNAVel3L8OXYhNtWAUdTgksNfNTLI9R_tk-dfI52HDcOemQY28g/exec";      // Apps Script logger web app URL (Execute as me, Anyone)
  var REPORT_URL = "https://script.google.com/a/macros/adtaxi.com/s/AKfycbwoStf-DSZL1OpAV8mLkSmfq5fiy4CLo1CREWKS92Fl2wR-xky0oBdo9AqV5I_r38fEdg/exec";   // Apps Script report web app URL (Execute as user accessing)
  // Company email domains allowed to sign in (from MNG_Email_Domains.xlsx, Dec. 2026). Shared with the sign-in page.
  var DOMAINS = ["21st-centurymedia.com", "adtaxi.com", "advocate-news.com", "aldenglobal.com", "bayareanewsgroup.com", "bostonherald.com", "broomfieldenterprise.com", "canoncitydailyrecord.com", "chicagomag.com", "chicagotribune.com", "chicoer.com", "chroniclet.com", "citizensvoice.com", "coloradohometownweekly.com", "courant.com", "dailybreeze.com", "dailybulletin.com", "dailycamera.com", "dailydemocrat.com", "dailyfreeman.com", "dailylocal.com", "dailynews.com", "dailypress.com", "dailytribune.com", "delcotimes.com", "denverpost.com", "digitalfirstmedia.com", "eastbaytimes.com", "eptrail.com", "fortmorgantimes.com", "greeleytribune.com", "journal-advocate.com", "lajollalight.com", "lamarledger.com", "lowellsun.com", "macombdaily.com", "marinij.com", "mcall.com", "medianewsgroup.com", "medina-gazette.com", "mercurynews.com", "milocalmedia.com", "montereyherald.com", "montgomerynews.com", "morningjournal.com", "morningsun.net", "nashobavalleyvoice.com", "news-herald.com", "nydailynews.com", "ocregister.com", "oneidadispatch.com", "orlandosentinel.com", "orovillemr.com", "paradisepost.com", "parkrecord.com", "pasadenastarnews.com", "pe.com", "petaluma360.com", "pilotonline.com", "pioneerpress.com", "pottsmerc.com", "prairiemountainmedia.com", "pressdemocrat.com", "presstelegram.com", "readingeagle.com", "record-bee.com", "redbluffdailynews.com", "redlandsdailyfacts.com", "reporterherald.com", "republicanherald.com", "sandiegouniontribune.com", "santacruzsentinel.com", "saratogian.com", "sbsun.com", "scng.com", "sduniontribune.com", "sentinelandenterprise.com", "sgvtribune.com", "sonomanews.com", "standardspeaker.com", "sunsentinel.com", "thenewsherald.com", "theoaklandpress.com", "thereporter.com", "thereporteronline.com", "thetimes-tribune.com", "times-standard.com", "timescall.com", "timesherald.com", "timesheraldonline.com", "timesshamrock.com", "toledoblade.com", "trentonian.com", "tribpub.com", "tribunecontentagency.com", "troyrecord.com", "twincities.com", "ukiahdailyjournal.com", "vagazette.com", "voicenews.com", "whittierdailynews.com", "willitsnews.com"];
  window.AZ_DOMAINS = DOMAINS;
  window.AZ_ALLOWED = function (email) { var m = /^[^\s@]+@([^\s@]+)$/.exec(String(email || "").trim().toLowerCase()); return !!m && DOMAINS.indexOf(m[1]) >= 0; };
  // Newspaper branding: people signed in with a newspaper's email address see that paper's logo in place of Adtaxi's
  // (group and corporate addresses see their group's logo; adtaxi.com keeps Adtaxi). Logos: /shared/brand/logos/.
  var BRANDS = {"21st-centurymedia.com":["mng","MediaNews Group"],"advocate-news.com":["advocate-news","Julesburg Advocate"],"aldenglobal.com":["mng","MediaNews Group"],"bayareanewsgroup.com":["bayareanewsgroup","Bay Area News Group"],"bostonherald.com":["bostonherald","Boston Herald"],"broomfieldenterprise.com":["broomfieldenterprise","Broomfield Enterprise"],"canoncitydailyrecord.com":["canoncitydailyrecord","Cañon City Daily Record"],"chicagomag.com":["tribpub","Tribune Publishing"],"chicagotribune.com":["chicagotribune","Chicago Tribune"],"chicoer.com":["chicoer","Chico Enterprise-Record"],"chroniclet.com":["chroniclet","The Chronicle-Telegram"],"citizensvoice.com":["citizensvoice","The Citizens' Voice"],"coloradohometownweekly.com":["coloradohometownweekly","Colorado Hometown Weekly"],"courant.com":["courant","Hartford Courant"],"dailybreeze.com":["dailybreeze","Daily Breeze"],"dailybulletin.com":["dailybulletin","Inland Valley Daily Bulletin"],"dailycamera.com":["dailycamera","Daily Camera"],"dailydemocrat.com":["dailydemocrat","Daily Democrat"],"dailyfreeman.com":["dailyfreeman","Daily Freeman"],"dailylocal.com":["dailylocal","Daily Local News"],"dailynews.com":["dailynews","Los Angeles Daily News"],"dailypress.com":["dailypress","Daily Press"],"dailytribune.com":["dailytribune","Daily Tribune"],"delcotimes.com":["delcotimes","Delaware County Daily Times"],"denverpost.com":["denverpost","The Denver Post"],"digitalfirstmedia.com":["mng","MediaNews Group"],"eastbaytimes.com":["eastbaytimes","East Bay Times"],"eptrail.com":["eptrail","Estes Park Trail-Gazette"],"fortmorgantimes.com":["fortmorgantimes","Fort Morgan Times"],"greeleytribune.com":["greeleytribune","Greeley Tribune"],"journal-advocate.com":["journal-advocate","Journal-Advocate"],"lajollalight.com":["sdut","The San Diego Union-Tribune"],"lamarledger.com":["lamarledger","Lamar Ledger"],"lowellsun.com":["lowellsun","The Sun (Lowell)"],"macombdaily.com":["macombdaily","The Macomb Daily"],"marinij.com":["marinij","Marin Independent Journal"],"mcall.com":["mcall","The Morning Call"],"medianewsgroup.com":["mng","MediaNews Group"],"medina-gazette.com":["medina-gazette","The Medina Gazette"],"mercurynews.com":["mercurynews","The Mercury News"],"milocalmedia.com":["mng","MediaNews Group"],"montereyherald.com":["montereyherald","Monterey Herald"],"montgomerynews.com":["montgomerynews","Montgomery Media"],"morningjournal.com":["morningjournal","The Morning Journal"],"morningsun.net":["morningsun","Morning Sun"],"nashobavalleyvoice.com":["nashobavalleyvoice","Nashoba Valley Voice"],"news-herald.com":["news-herald","The News-Herald"],"nydailynews.com":["nydailynews","New York Daily News"],"ocregister.com":["ocregister","The Orange County Register"],"oneidadispatch.com":["oneidadispatch","Oneida Daily Dispatch"],"orlandosentinel.com":["orlandosentinel","Orlando Sentinel"],"orovillemr.com":["orovillemr","Oroville Mercury-Register"],"paradisepost.com":["paradisepost","Paradise Post"],"parkrecord.com":["parkrecord","The Park Record"],"pasadenastarnews.com":["pasadenastarnews","Pasadena Star-News"],"pe.com":["pe","The Press-Enterprise"],"petaluma360.com":["petaluma360","Petaluma Argus-Courier"],"pilotonline.com":["pilotonline","The Virginian-Pilot"],"pioneerpress.com":["pioneerpress","Pioneer Press"],"pottsmerc.com":["pottsmerc","The Mercury"],"prairiemountainmedia.com":["prairiemountainmedia","Prairie Mountain Media"],"pressdemocrat.com":["pressdemocrat","The Press Democrat"],"presstelegram.com":["presstelegram","Press-Telegram"],"readingeagle.com":["readingeagle","Reading Eagle"],"record-bee.com":["record-bee","Lake County Record-Bee"],"redbluffdailynews.com":["redbluffdailynews","Red Bluff Daily News"],"redlandsdailyfacts.com":["redlandsdailyfacts","Redlands Daily Facts"],"reporterherald.com":["reporterherald","Loveland Reporter-Herald"],"republicanherald.com":["republicanherald","Republican Herald"],"sandiegouniontribune.com":["sdut","The San Diego Union-Tribune"],"santacruzsentinel.com":["santacruzsentinel","Santa Cruz Sentinel"],"saratogian.com":["saratogian","The Saratogian"],"sbsun.com":["sbsun","The Sun (San Bernardino)"],"scng.com":["scng","Southern California News Group"],"sduniontribune.com":["sdut","The San Diego Union-Tribune"],"sentinelandenterprise.com":["sentinelandenterprise","Sentinel & Enterprise"],"sgvtribune.com":["sgvtribune","San Gabriel Valley Tribune"],"sonomanews.com":["sonomanews","Sonoma Index-Tribune"],"standardspeaker.com":["standardspeaker","Standard-Speaker"],"sunsentinel.com":["sunsentinel","South Florida Sun Sentinel"],"thenewsherald.com":["thenewsherald","The News-Herald"],"theoaklandpress.com":["theoaklandpress","The Oakland Press"],"thereporter.com":["thereporter","The Reporter (Vacaville)"],"thereporteronline.com":["thereporteronline","The Reporter (Lansdale)"],"thetimes-tribune.com":["thetimes-tribune","The Times-Tribune"],"times-standard.com":["times-standard","Times-Standard"],"timescall.com":["timescall","Times-Call"],"timesherald.com":["timesherald","The Times Herald"],"timesheraldonline.com":["timesheraldonline","Times-Herald (Vallejo)"],"timesshamrock.com":["mng","MediaNews Group"],"toledoblade.com":["mng","The Blade"],"trentonian.com":["trentonian","The Trentonian"],"tribpub.com":["tribpub","Tribune Publishing"],"tribunecontentagency.com":["tribpub","Tribune Publishing"],"troyrecord.com":["troyrecord","The Record"],"twincities.com":["pioneerpress","Pioneer Press"],"ukiahdailyjournal.com":["ukiahdailyjournal","Ukiah Daily Journal"],"vagazette.com":["vagazette","The Virginia Gazette"],"voicenews.com":["macombdaily","The Macomb Daily"],"whittierdailynews.com":["whittierdailynews","Whittier Daily News"],"willitsnews.com":["norcal","NorCal Community Media"]};
  window.AZ_BRAND_FOR = function (email) {
    var m = /@([^\s@]+)$/.exec(String(email || "").trim().toLowerCase()), b = m && BRANDS[m[1]];
    return b ? { key: b[0], name: b[1], logo: "/shared/brand/logos/" + b[0] + ".png?v=2" } : null;
  };
  // Every paper's logo gets about the same visual weight: wide wordmarks are shorter, compact ones taller (inside the white badge)
  window.AZ_BRAND_SIZE = function (im, scale) {
    var a = im.naturalWidth / im.naturalHeight; if (!a || !isFinite(a)) return;
    scale = scale || (im.closest && im.closest(".az-print-head, .rz-persona-print") ? 1.2 : 1);
    var h = Math.max(20, Math.min(46, Math.sqrt(9600 / a))), w = Math.min(330, h * a); h = w / a;
    im.style.setProperty("height", Math.round(h * scale) + "px", "important"); im.style.setProperty("width", Math.round(w * scale) + "px", "important");
  };
  // Admins: the Admin button shows only when one of these people is signed in
  var ADMIN_USERS = ["mworonoff@adtaxi.com", "jflanagan@adtaxi.com"];
  if (location.pathname === SIGNIN) return;   // the sign-in page loads this file only for the domain list
  var IDLE_MIN = 30, PING_S = 60;

  // The sign-in cookie has no expiry date, so the browser drops it when it closes: no cookie, no sign-in
  function read() {
    var m = document.cookie.match(/(?:^|; )az-signin3=([^;]*)/);
    if (!m) return null;
    try { var v = localStorage.getItem(KEY); if (v) return JSON.parse(v); } catch (e) {}
    try { return JSON.parse(decodeURIComponent(m[1])); } catch (e) {}
    return null;
  }

  window.AdtaxiSignOut = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    document.cookie = "az-signin3=; path=/; max-age=0; samesite=lax";
    location.href = SIGNIN;
  };

  // Sign-in lasts for one visit: it ends when the browser closes or after SESSION_MIN minutes away from the site
  var SESSION_MIN = 30, s = read();
  if (!(s && s.t && s.name && Date.now() - (s.last || s.t) < SESSION_MIN * 60000 && window.AZ_ALLOWED(s.email))) {
    document.documentElement.style.visibility = "hidden";
    location.replace(SIGNIN + "?next=" + encodeURIComponent(location.pathname + location.search + location.hash));
    return;
  }
  // Keep the visit's sign-in alive while the site is in use (saved at most once a minute)
  var touched = 0;
  function touch() {
    var now = Date.now(); if (now - touched < 60000) return; touched = now; s.last = now;
    var rec = JSON.stringify(s);
    try { localStorage.setItem(KEY, rec); } catch (e) {}
    document.cookie = "az-signin3=" + encodeURIComponent(rec) + "; path=/; samesite=lax" + (location.protocol === "https:" ? "; secure" : "");   // no max-age: ends with the browser
  }
  touch();
  ["pointerdown", "keydown", "scroll", "visibilitychange"].forEach(function (ev) { window.addEventListener(ev, touch, { passive: true }); });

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

  // ---------- Downloads ----------
  // Each file the site hands over (decks and PDFs it builds, exports, report and walkthrough files) goes to the visit log
  // as a "download" entry: page, file name and format. Videos and pictures don't count. Google Slides = a PowerPoint
  // saved while the Google Drive tab the "Google Slides" choice opens is still recent.
  (function () {
    if (!LOG_URL) return;
    var FILE = /\.(pdf|pptx|xlsx|xls|csv|docx|zip)$/i, last = { k: "", t: 0 }, slidesUntil = 0;
    var NAMES = { pdf: "PDF", pptx: "PowerPoint", xlsx: "Excel", xls: "Excel", csv: "CSV", docx: "Word", zip: "ZIP" };
    function note(a) {
      try {
        var name = a.getAttribute("download") || "", href = a.getAttribute("href") || "";
        if (!name || !FILE.test(name)) { var f = decodeURIComponent(href.split(/[?#]/)[0].split("/").pop() || ""); if (FILE.test(f)) name = name || f; }
        if (!FILE.test(name)) return;
        var now = Date.now(); if (last.k === name && now - last.t < 3000) return; last = { k: name, t: now };
        var ext = name.split(".").pop().toLowerCase(), fmt = ext === "pptx" && now < slidesUntil ? "Google Slides" : NAMES[ext];
        send({ t: "download", v: visitId(), p: location.pathname + location.search, m: viewMode(), f: name.slice(0, 160), x: fmt });
      } catch (e) {}
    }
    var click = HTMLAnchorElement.prototype.click, fire = HTMLAnchorElement.prototype.dispatchEvent;
    HTMLAnchorElement.prototype.click = function () { note(this); return click.apply(this, arguments); };
    HTMLAnchorElement.prototype.dispatchEvent = function (ev) { if (ev && ev.type === "click") note(this); return fire.apply(this, arguments); };
    document.addEventListener("click", function (e) { var a = e.isTrusted && e.target && e.target.closest && e.target.closest("a[href]"); if (a) note(a); }, true);
    // Leave-behinds saved through the browser's print window ("Save as PDF") count once each time the window opens
    var print = window.print;
    window.print = function () {
      try {
        var now = Date.now();
        if (!(last.k === "print" && now - last.t < 3000)) { last = { k: "print", t: now };
          send({ t: "download", v: visitId(), p: location.pathname + location.search, m: viewMode(), f: ((document.title || "Page") + " (print window)").slice(0, 160), x: "PDF (print)" }); }
      } catch (e) {}
      return print.apply(window, arguments);
    };
    var open = window.open;
    window.open = function (u) { if (/drive\.google\.com/.test(String(u || ""))) slidesUntil = Date.now() + 60000; return open.apply(window, arguments); };
  })();

  // ---------- Problem reports ----------
  // A script error, or a page still showing its "Loading…" message after 25 seconds, is sent to the visit log as an
  // "error" entry (page, message, browser), and the log emails the site owner. A stuck page also tells the user plainly.
  (function () {
    var sent = 0, lastErr = "";
    function report(kind, msg) {
      if (!LOG_URL || sent >= 3) return; sent++;
      send({ t: "error", v: visitId(), p: location.pathname + location.search, m: viewMode(), k: kind,
             x: String(msg || "").slice(0, 400), ua: navigator.userAgent.slice(0, 200), w: window.innerWidth });
    }
    window.addEventListener("error", function (e) {
      if (e && e.target && e.target !== window && (e.target.src || e.target.href)) return;   // a picture or file that didn't load: not a script error
      lastErr = (e && e.message ? e.message : "Script error") + (e && e.filename ? " (" + e.filename.replace(location.origin, "") + ":" + e.lineno + ")" : "");
      if (/^Script error\.?$/.test(lastErr)) return;   // from another site's script: no detail, and not ours to fix
      report("script", lastErr);
    }, true);
    window.addEventListener("unhandledrejection", function (e) {
      var r = e && e.reason; lastErr = (r && (r.message || String(r))) || "Unhandled promise rejection";
      report("promise", lastErr);
    });
    function stuckCheck() {
      var p = document.querySelector("#app > .az-loading");
      if (!p || p.getAttribute("data-stuck")) return;
      p.setAttribute("data-stuck", "1");
      p.innerHTML = "<b>This page didn\u2019t finish loading.</b><br>We\u2019ve been notified and are looking into it. " +
        "Please try again in a few minutes.<br><button type=\"button\" class=\"az-btn\" style=\"margin-top:12px\">Try again</button>";
      p.querySelector("button").addEventListener("click", function () { location.reload(); });
      report("stuck", "Still loading after 25 seconds" + (lastErr ? ". Last error: " + lastErr : ""));
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(stuckCheck, 25000); });
    else setTimeout(stuckCheck, 25000);
  })();

  var em = String(s.email || "").trim().toLowerCase();
  // ---------- Newspaper branding ----------
  // Site pages carry the MAPPi logo for everyone. On downloads and printouts (leave-behinds, proposals), a newspaper email
  // swaps the Adtaxi logo for the paper's logo on a white badge and reads "Prepared by <paper>"; adtaxi.com addresses keep Adtaxi.
  var B = window.AZ_BRAND_FOR(em);
  if (B) {
    window.AZ_BRAND = B;
    var css = document.createElement("style");
    css.textContent = 'img[src*="adtaxi-logo.svg"]{visibility:hidden}' +
      "img.az-brandlogo{visibility:visible;width:auto;height:40px;max-width:none!important;max-height:none!important;object-fit:contain;background:#fff;border-radius:8px;padding:7px 11px;box-sizing:content-box;flex:none}" +
      ".az-print-head img.az-brandlogo,.rz-persona-print img.az-brandlogo{padding:0;background:none}";
    (document.head || document.documentElement).appendChild(css);
    var brandText = function (t) {
      return t.replace(/Adtaxi Market Analyzer/g, "Market Analyzer").replace(/Prepared by Adtaxi/g, "Prepared by " + B.name);
    };
    var brand = function () {
      document.querySelectorAll('img[src*="adtaxi-logo.svg"]').forEach(function (im) {
        im.src = B.logo; im.alt = B.name; im.classList.add("az-brandlogo"); im.removeAttribute("width"); im.removeAttribute("height");
        if (im.complete && im.naturalWidth) window.AZ_BRAND_SIZE(im); else im.addEventListener("load", function () { window.AZ_BRAND_SIZE(im); }, { once: true });
      });
      if (!document.body) return;
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return /Adtaxi Market Analyzer|Prepared by Adtaxi/.test(n.nodeValue) ? 1 : 3; } }), n, list = [];
      while ((n = w.nextNode())) list.push(n);
      list.forEach(function (x) { var v = brandText(x.nodeValue); if (v !== x.nodeValue) x.nodeValue = v; });
      if (/Adtaxi/.test(document.title)) document.title = document.title.replace(/Adtaxi Market Analyzers?/g, B.name + " Market Analyzers").replace(/\bAdtaxi\b/g, B.name);
    };
    var bp = 0, bsoon = function () { if (!bp) bp = setTimeout(function () { bp = 0; brand(); }, 60); };
    var bstart = function () { brand(); try { new MutationObserver(bsoon).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) {} };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bstart); else bstart();
  }

  // ---------- "Powered by adtaxi" footer (MAPPi branding) ----------
  // Every page shows it at the bottom; it's left off printouts and downloads, which carry their own logo. A page that
  // ends in a dark footer gets the light version inside that footer; otherwise a small footer with the dark version.
  function addPowered() {
    if (!document.body || document.querySelector(".az-powered, footer .powered") || /signin\.html$/.test(location.pathname)) return;
    var st = document.createElement("style");
    st.textContent = ".az-powered{display:flex;justify-content:center;align-items:center;padding:22px 16px 26px}.az-powered img{height:30px;width:auto}" +
      "footer .az-powered{padding:18px 0 0}@media print{.az-powered{display:none!important}}";
    document.head.appendChild(st);
    var foot = document.querySelector("body > footer:not(.src)"), dark = false;
    if (foot) {
      var m = getComputedStyle(foot).backgroundColor.match(/\d+(\.\d+)?/g);
      if (m && (m.length < 4 || +m[3] > 0)) dark = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) < 128;
    }
    var box = document.createElement("div"); box.className = "az-powered";
    var im = document.createElement("img"); im.alt = "Powered by Adtaxi"; im.width = 149; im.height = 46;
    im.src = "/shared/brand/mappi/mappi-powered-" + (dark ? "light" : "dark") + ".png";
    box.appendChild(im);
    if (foot && dark) foot.appendChild(box); else document.body.appendChild(box);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addPowered); else addPowered();

  // ---------- Admin button (admins only) ----------
  var isAdmin = ADMIN_USERS.indexOf(String(em || "").trim().toLowerCase()) >= 0;   // adtaxi.com addresses only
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
