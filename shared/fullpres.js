/* Full presentation: a storyboard of every slide that fits the rep's category, strategy and trade area, then one deck
   (PowerPoint, PDF or Google Slides) of the slides they keep. Opened from the Proposal panel (shared/radius.js
   openFullPres). The story: we know your category, your market, your best prospects and how to reach them; then the
   proposal, proof, measurement, a summary and next steps.
   Native slides use the proposal's frame (shared/proposal.js) so the deck looks like one piece; existing material
   (category slides, one-sheets, case studies) goes in as pictures. Prospect tiers: shared/media/prospects.json. */
(function () {
  "use strict";
  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.replace(/[^\/]*$/, "") : "../shared/";
  var SL = BASE + "slides/";
  var VENDOR = BASE + "vendor/";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  // Analyzer category -> category slides in shared/slides (same as shared/slides.js)
  var SLIDE_CAT = { auto: "auto", "higher-ed": "education", financial: "finance", furniture: "furniture", healthcare: "healthcare",
                    "home-services": "home-improvement", legal: "legal", travel: "travel" };
  var nf = function (x) { return Math.round(x).toLocaleString("en-US"); };
  var money = function (x) { return "$" + nf(x); };
  var pct = function (x, d) { return (x * 100).toFixed(d == null ? 0 : d) + "%"; };
  function approx(x) { if (x == null || !isFinite(x)) return "—"; var st = x >= 100000 ? 1000 : x >= 10000 ? 100 : x >= 1000 ? 10 : 1; return nf(Math.round(x / st) * st); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") n.textContent = attrs[k]; else if (k === "html") n.innerHTML = attrs[k]; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]); else if (attrs[k] != null) n.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  /* The cover's logo spot, in the rings at top right: the Adtaxi circle as it is; a paper's wide wordmark on a white
     rounded bar; a squarish paper logo in a white circle */
  function coverLogo(ctx) {
    if (!ctx.logoPng) return Promise.resolve(null);
    if (!window.AZ_BRAND) return Promise.resolve({ data: ctx.logoPng, kind: "circle" });
    return new Promise(function (ok) {
      var im = new Image();
      im.onload = function () { try {
        var round = (ctx.logoAspect || 1) < 2, cv = document.createElement("canvas"), g = cv.getContext("2d");
        cv.width = round ? 420 : 1120; cv.height = round ? 420 : 260; g.fillStyle = "#ffffff"; g.beginPath();
        if (round) g.arc(210, 210, 210, 0, 2 * Math.PI);
        else { var r = 130, w = cv.width, h = cv.height; g.moveTo(r, 0); g.lineTo(w - r, 0); g.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2); g.lineTo(r, h); g.arc(r, r, r, Math.PI / 2, 3 * Math.PI / 2); }
        g.fill();
        var bw = round ? 290 : cv.width - 150, bh = round ? 290 : cv.height - 70, sc = Math.min(bw / im.naturalWidth, bh / im.naturalHeight), w2 = im.naturalWidth * sc, h2 = im.naturalHeight * sc;
        g.drawImage(im, (cv.width - w2) / 2, (cv.height - h2) / 2, w2, h2);
        ok({ data: cv.toDataURL("image/png"), kind: round ? "circle" : "bar" });
      } catch (e) { ok(null); } };
      im.onerror = function () { ok(null); };
      im.src = ctx.logoPng;
    });
  }
  function getJSON(url) { return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function load(src) { return window.AdtaxiDownload.load(src); }
  // An image file as a data URL plus its shape (width / height)
  function imageData(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error("missing " + url); return r.blob(); }).then(function (b) {
      return new Promise(function (ok, fail) { var fr = new FileReader(); fr.onload = function () { ok(fr.result); }; fr.onerror = fail; fr.readAsDataURL(b); });
    }).then(function (data) {
      return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok({ data: data, aspect: im.naturalWidth / im.naturalHeight }); }; im.onerror = function () { ok({ data: data, aspect: 16 / 9 }); }; im.src = data; });
    });
  }

  /* ---------- Slide drawing helpers (PptxGenJS, or the PDF stand-in in shared/proposal-pdf.js: rectangles, text, images, tables) ---------- */
  var P, C, FONT;
  function T(s, text, o) { s.addText(text, Object.assign({ fontFace: FONT, color: C.ink, margin: 0, isTextBox: true, valign: "top" }, o)); }
  function rect(pres, s, x, y, w, h, color, round) { s.addShape(round ? pres.shapes.ROUNDED_RECTANGLE : pres.shapes.RECTANGLE, Object.assign({ x: x, y: y, w: w, h: h, fill: { color: color }, line: { color: color } }, round ? { rectRadius: round } : {})); }
  function head(s, title, sub) {
    T(s, title, { x: 0.4, y: 0.95, w: 9.2, h: 0.5, fontSize: 23, bold: true, color: "111111", fit: "shrink" });
    if (sub) T(s, sub, { x: 0.4, y: 1.42, w: 9.2, h: 0.3, fontSize: 11, color: C.muted, fit: "shrink" });
  }
  function kicker(s, text, y) { T(s, text.toUpperCase(), { x: 0.4, y: y, w: 9.2, h: 0.22, fontSize: 8.5, bold: true, color: C.teal, charSpacing: 1 }); }
  function source(s, text) { T(s, text, { x: 0.4, y: 6.55, w: 9.2, h: 0.4, fontSize: 7.5, color: C.muted, valign: "bottom", fit: "shrink" }); }
  function picture(s, img, x, y, w, h) {   // fit inside the box, centered
    var bw = w, bh = w / img.aspect; if (bh > h) { bh = h; bw = h * img.aspect; }
    s.addImage({ data: img.data, x: x + (w - bw) / 2, y: y + (h - bh) / 2, w: bw, h: bh });
  }
  function tile(pres, s, x, y, w, h, big, label, note, dark) {
    if (P.style && P.style.outlook) {   // the Outlook's stat tiles: label, then the number, then the note, under a teal rule
      rect(pres, s, x, y, w, h, OL.tile); rect(pres, s, x, y, w, 0.06, C.teal);
      T(s, String(label).toUpperCase(), { x: x + 0.12, y: y + 0.16, w: w - 0.24, h: 0.22, fontSize: 8, bold: true, color: C.teal, fit: "shrink" });
      T(s, big, { x: x + 0.12, y: y + 0.4, w: w - 0.24, h: 0.42, fontSize: 21, bold: true, color: "111111", fit: "shrink" });
      if (note) T(s, note, { x: x + 0.12, y: y + 0.84, w: w - 0.24, h: h - 0.9, fontSize: 8, color: C.muted, fit: "shrink" });
      return;
    }
    rect(pres, s, x, y, w, h, dark ? C.teal : C.mint, 0.06);
    T(s, big, { x: x + 0.12, y: y + 0.08, w: w - 0.24, h: 0.45, fontSize: 20, bold: true, color: dark ? C.white : C.teal, fit: "shrink" });
    T(s, label, { x: x + 0.12, y: y + 0.55, w: w - 0.24, h: 0.25, fontSize: 9.5, bold: true, color: dark ? C.white : C.ink, fit: "shrink" });
    if (note) T(s, note, { x: x + 0.12, y: y + 0.8, w: w - 0.24, h: h - 0.86, fontSize: 8, color: dark ? C.mint : C.muted, fit: "shrink" });
  }
  var OL = { tile: "F2F6F5", panel: "F2F6F5" };
  // The Outlook's teal "What this means" box
  function means(pres, s, x, y, w, h, label, text) {
    rect(pres, s, x, y, w, h, C.teal);
    T(s, label.toUpperCase(), { x: x + 0.2, y: y + 0.12, w: w - 0.4, h: 0.22, fontSize: 8.5, bold: true, color: "BFE3DC", charSpacing: 1 });
    T(s, text, { x: x + 0.2, y: y + 0.38, w: w - 0.4, h: h - 0.46, fontSize: 12.5, color: C.white, fit: "shrink" });
  }
  // The Outlook's light panels with a teal edge
  function panel(pres, s, x, y, w, h) { rect(pres, s, x, y, w, h, OL.panel); rect(pres, s, x, y, 0.06, h, C.teal); }
  function bullets(items, o) {
    return items.map(function (t, i) { return { text: t, options: Object.assign({ bullet: { indent: 12 }, breakLine: i < items.length - 1 }, o || {}) }; });
  }

  /* ---------- Data for the deck ---------- */
  function gather(R) {
    var A = R.allocation(), s = R.state;
    return Promise.all([R.benchmarks(), R.logoImage(), getJSON(BASE + "media/prospects.json?v=20261217b"), getJSON("../analyzers/economy.json?v=" + Date.now()),
      getJSON(BASE + "timing.json?v=20261205t"), getJSON(BASE + "media/outlooks.json?v=20261217d")]).then(function (r) {
      var bench = r[0], logo = r[1], ctx = R.proposalContext(bench, logo), ctx0 = R.cfg.context ? R.cfg.context() || {} : {};
      var cat = R.resultsCat(), catKey = cat === "apartment" ? "apartments" : cat;
      var folder = (location.pathname.split("/").filter(Boolean)[0] || "").toLowerCase();
      var prof = s.profile && R.profiles && R.profiles[s.profile];
      var ad = ctx0.ad, adSub = ad && ad.subs ? (ad.subs[s.profile] || ad.subs[ctx0.sub]) : null;
      var sign = {}; try { sign = JSON.parse(localStorage.getItem("az-signin3") || "{}") || {}; } catch (e) { /* none */ }
      var spend = (window.AdtaxiCatSpend || []).filter(function (c) { return c.id === catKey; })[0] || null;
      var timing = r[4], tm = timing && timing.map && timing.map[catKey], codes = tm ? [].concat(tm[ctx0.sub] || tm[s.profile] || tm._default || []) : [];
      var series = codes.length && timing.series ? timing.series[codes[0]] : null;
      var drivers = timing && timing.drivers ? timing.drivers[catKey] || [] : [];
      // The service's tiers: the chosen profile, else the analyzer's service, else a profile whose filters match the audience
      var pid = s.profile || (R.profiles && R.profiles[ctx0.sub] ? ctx0.sub : null);
      if (!pid && R.profiles) Object.keys(R.profiles).forEach(function (k) { if (!pid && JSON.stringify(R.profiles[k].sel) === JSON.stringify(s.sel)) pid = k; });
      var tiers = r[2] && r[2].cats && r[2].cats[folder] && pid ? r[2].cats[folder][pid] : null;
      var rows = R.visible(), base = 0; rows.forEach(function (x) { var b = R.baseOf(x.i); if (b) base += b; });
      var D = {
        R: R, A: A, ctx: ctx, bench: bench, cat: cat, catKey: catKey, slideCat: SLIDE_CAT[cat] || null, folder: folder,
        service: (ctx0.subLabel || (prof && prof.label) || R.cfg.title || "").replace(/^Zip Code Radius Tool - /, ""),
        print: !!R.news || document.body.classList.contains("print-view"), news: R.newsLast || null, nvp: R.news ? R.newsVsProspects() : null,
        adSub: adSub && adSub.rows && adSub.rows.length ? adSub : null, adNoun: adSub && (adSub.noun || adSub.audience) ? adSub.noun || adSub.audience : ctx.audienceNoun,
        economy: r[3], spend: spend, series: series, drivers: drivers, timingSrc: timing && timing.sources && series ? timing.sources[series.source] : null,
        tiers: tiers, pid: pid, ol: r[5] && r[5].cats ? r[5].cats[folder] || null : null, rows: rows, base: base, unit: R.cfg.hhCount ? "households" : "people",
        goal: (R.fpGoal && R.fpGoal.value || "").trim(), rep: { name: sign.name || "", email: sign.email || "", company: sign.company || "" },
        brand: window.AZ_BRAND ? window.AZ_BRAND.name : "Adtaxi",
        planIds: (A.channels || []).map(function (c) { return c.id; }),
        date: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })
      };
      // Prospect tiers counted in this area
      D.nr = D.print ? R.newsReach() : null;
      // Newspaper reach index for a set of ZIP counts: reach weighted by where those people live vs. the area (100 = same)
      D.newsIndex = function (byZip) {
        if (!D.nr) return null; var a = 0, w = 0;
        Object.keys(byZip).forEach(function (z) { var p = D.nr.zip[z]; if (p != null && byZip[z] > 0) { a += byZip[z] * p; w += byZip[z]; } });
        return w ? a / w / D.nr.area * 100 : null;
      };
      D.spot = D.ol && D.ol.spotlights && pid ? D.ol.spotlights[pid] || null : null;
      if (typeof D.spot === "string") D.spot = D.ol.spotlights[D.spot] || null;   // related profiles share one Outlook page
      if (tiers) D.tierCounts = tiers.tiers.map(function (t) { var c = R.countSel(t.sel, true), n = c.total; return { n: n, share: n != null && base ? n / base : null, news: D.newsIndex(c.zip) }; });
      // Case studies: the category's own first, then related ones, then those that used the most of the plan's channels
      var RS = window.AdtaxiResults;
      if (RS && RS.match) { var m = RS.match(cat, D.planIds); D.cases = m.inCat.concat(m.related, m.byChannel).slice(0, 2).map(function (x) { return x.item; }); D.caseBase = RS.base; }
      else D.cases = [];
      return coverLogo(ctx).then(function (b) { D.coverLogo = b; return D; });
    });
  }

  /* ---------- The slides ---------- */
  // Each: id, section, name, line (what it shows), ok(D) when it applies, img(D) for picture slides, preview(D) HTML for
  // the storyboard, draw(pres, D, n, assets)
  var SECTIONS = [["open", "Opening"], ["category", "We know your category"], ["market", "We know your market"], ["prospects", "We know your best prospects"],
                  ["reach", "We know how to reach them"], ["close", "Close"]];
  // The category as the Outlook covers name it
  var OUTLOOK_NAMES = { "apartment-analyzer": "Apartments", auto: "Auto Dealerships", ecommerce: "Ecommerce", financial: "Financial Services", franchise: "Franchise Development",
    "furniture-analyzer": "Furniture Industry", healthcare: "Healthcare", "higher-ed": "Higher Education", "home-services": "Home Services", legal: "Legal Services", restaurants: "Restaurants", travel: "Travel" };
  function catName(D) { return D.spend ? D.spend.label : D.service; }
  var SLIDES = [
    { id: "cover", sec: "open", name: "Cover", line: "Client, market, date and logo, in the Outlook cover design", ok: function () { return true; },
      bg: function (D) { return SL + "cover-" + D.folder + ".jpg?v=20261217b"; },
      preview: function (D) { return '<div class="fp-dark"' + (D.folder ? ' style="justify-content:flex-start;background:#000 url(' + SL + "cover-" + D.folder + '.jpg?v=20261217b) center/cover"' : "") + '><small>PREPARED FOR</small><b>' + esc(D.ctx.client) + '</b><span>' + esc(D.service) + " plan</span></div>"; },
      draw: function (pres, D, n, a) {   // the Outlook cover's design: rings and logo at top right, the photo in a tilted window, the category icon on a teal tile
        var s = pres.addSlide(); s.background = { color: "000000" };
        if (a) s.addImage({ data: a.data, x: 0, y: 0, w: 10, h: 7.5 });
        var L = D.coverLogo;
        if (L && L.kind === "circle") s.addImage({ data: L.data, x: 8.875 - 0.66, y: 0.94 - 0.66, w: 1.32, h: 1.32 });
        else if (L) s.addImage({ data: L.data, x: 6.19, y: 0.375, w: 3.5, h: 0.81 });
        var name = D.ctx.client, long = name.length > 17, sub = D.goal || D.service + " marketing plan";
        T(s, "PREPARED FOR", { x: 0.56, y: 0.78, w: 5, h: 0.26, fontSize: 11, bold: true, color: "1FB5A0", charSpacing: 1 });
        T(s, name, { x: 0.55, y: 1.04, w: 4.0, h: long ? 1.2 : 0.62, fontSize: 34, bold: true, color: C.white, fit: "shrink" });
        var y = long ? 2.3 : 1.72;
        T(s, sub, { x: 0.56, y: y, w: 5.6, h: 0.36, fontSize: 16, color: "E1E1E1", fit: "shrink" });
        var pills = [D.date, D.ctx.placeShort ? D.ctx.placeShort + (D.R.state.mode === "area" ? " \u00b7 custom trade area" : " \u00b7 " + D.R.state.r + "-mile trade area") : "Custom trade area"], px = 0.56;
        pills.forEach(function (t) {
          var w = t.length * 0.078 + 0.4;
          s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: px, y: y + 0.52, w: w, h: 0.38, rectRadius: 0.07, line: { color: "FFFFFF", width: 1 } });
          T(s, t, { x: px, y: y + 0.52, w: w, h: 0.38, fontSize: 11, color: C.white, align: "center", valign: "middle" });
          px += w + 0.14;
        });
        // on the teal tile, under the category icon: the service and the category
        T(s, D.service, { x: 7.4, y: 3.92, w: 2.2, h: 0.68, fontSize: 20, bold: true, color: C.white, align: "center", valign: "bottom", fit: "shrink" });
        rect(pres, s, 7.94, 4.66, 1.12, 0.03, "C8F0EA");
        T(s, String(OUTLOOK_NAMES[D.folder] || catName(D)).toUpperCase(), { x: 7.5, y: 4.74, w: 2.0, h: 0.26, fontSize: 9, bold: true, color: C.white, align: "center", charSpacing: 0.5, fit: "shrink" });
      } },
    { id: "agenda", sec: "open", name: "Agenda", line: "The client's goal and what you'll cover", ok: function () { return true; },
      preview: function (D) { return "<b>Today's conversation</b>" + (D.goal ? "<em>Goal: " + esc(D.goal) + "</em>" : "") + "<ol><li>Your category</li><li>Your market</li><li>Your best prospects</li><li>How to reach them</li></ol>"; },
      draw: function (pres, D, n) { agendaSlide(pres, D, n, -1); } },
    { id: "whynow", sec: "category", name: "Why now", line: "The category's outlook and four indicators", ok: function (D) { return !!(D.ol && D.ol.summary); },
      preview: function (D) { var S = D.ol.summary; return "<b>" + esc(S.headline) + "</b><div class='fp-kpis'>" + S.kpis.map(function (k) { return pick(D, k); }).filter(Boolean).slice(0, 3).map(function (k) { return "<span><i>" + esc(k.value) + "</i>" + esc(k.label) + "</span>"; }).join("") + "</div>"; },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var S = D.ol.summary;
        head(s, "Why now: " + S.headline, catName(D) + " outlook, " + D.ol.edition + " · data as of " + D.ol.asOf);
        T(s, S.lead, { x: 0.4, y: 1.85, w: 9.2, h: 0.75, fontSize: 12.5, fit: "shrink" });
        var ks = S.kpis.map(function (k) { return pick(D, k); }).filter(Boolean).slice(0, 4), w = (9.2 - 0.15 * (ks.length - 1)) / ks.length;
        ks.forEach(function (k, i) { tile(pres, s, 0.4 + i * (w + 0.15), 2.75, w, 1.75, k.value, k.label, k.note, i === 0); });
        means(pres, s, 0.4, 4.7, 9.2, 1.2, "What this means for " + (D.service || catName(D)) + " marketers", (!D.print && S.meansDigital) || S.means);
        var cc = D.economy && D.economy.slides ? D.economy.slides.filter(function (x) { return x.id === "confidence" || /confidence/i.test(x.pill || ""); })[0] : null;
        if (cc) T(s, [{ text: "Nationally: ", options: { bold: true } }, { text: "consumer confidence " + cc.value + (cc.change ? " (" + cc.change + ")" : "") + ", " + (cc.period || "") + "." }], { x: 0.4, y: 6.0, w: 9.2, h: 0.3, fontSize: 10.5, fit: "shrink" });
        source(s, "Source: Adtaxi Category Outlook, " + catName(D) + ", " + D.ol.edition + ", and the sources named in each figure" + (cc ? "; The Conference Board." : "."));
      } },
    { id: "economy", sec: "category", name: "Why now", line: "The economy your customers are spending in", ok: function (D) { return !(D.ol && D.ol.summary) && !!(D.economy && D.economy.slides && D.economy.slides.length); },
      preview: function (D) { return "<b>Why now</b><div class='fp-kpis'>" + D.economy.slides.slice(0, 3).map(function (x) { return "<span><i>" + esc(x.value) + "</i>" + esc(x.pill) + "</span>"; }).join("") + "</div>"; },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var E = D.economy;
        head(s, "Why now: the economy your customers are spending in", "National indicators, updated monthly");
        var list = E.slides.filter(function (x) { return x.value; }).slice(0, 4), w = (9.2 - 0.15 * (list.length - 1)) / list.length;
        list.forEach(function (x, i) { tile(pres, s, 0.4 + i * (w + 0.15), 1.95, w, 1.75, x.value, x.pill, (x.change ? x.change + ". " : "") + (x.period || ""), i === 0); });
        var take = list.map(function (x) { return x.takeaway; }).filter(Boolean)[0] || E.takeaway;
        if (take) { kicker(s, "What it means for you", 3.95); T(s, take, { x: 0.4, y: 4.22, w: 9.2, h: 0.9, fontSize: 14, fit: "shrink" }); }
        var b = list.map(function (x) { return x.bullet; }).filter(Boolean).slice(0, 3);
        if (b.length) T(s, bullets(b), { x: 0.4, y: 5.15, w: 9.2, h: 1.3, fontSize: 11, color: C.ink, paraSpaceAfter: 3, fit: "shrink" });
        source(s, "Sources: " + list.map(function (x) { return (x.source || "").replace(/\s*\(.*$/, "").split(/[.;]/)[0]; }).filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).join("; ") + ".");
      } },
    { id: "market", sec: "category", name: "Industry stats", line: "Category market size and buyers", ok: function (D) { return !!D.slideCat; },
      img: function (D) { return SL + D.slideCat + "-market.png"; },
      draw: function (pres, D, n, a) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n);
        head(s, "The " + catName(D).toLowerCase() + " market", "Market size and who's buying (national)"); picture(s, a, 0.4, 1.85, 9.2, 5.1);
      } },
    { id: "spotlight", sec: "category", name: "Spotlight on the service", line: "The client's trade: demand, buyers and the mix that works", ok: function (D) { return !!D.spot; },
      preview: function (D) { var S = D.spot; return "<b>Spotlight: " + esc(S.title) + "</b><div class='fp-kpis'>" + S.stats.map(function (k) { return pick(D, k); }).filter(Boolean).slice(0, 3).map(function (k) { return "<span><i>" + esc(k.value) + "</i>" + esc(k.label) + "</span>"; }).join("") + "</div>"; },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var S = D.spot;
        kicker(s, "Spotlight on", 0.92);
        T(s, S.title, { x: 0.4, y: 1.12, w: 9.2, h: 0.48, fontSize: 23, bold: true, color: "111111", fit: "shrink" });
        T(s, S.lead, { x: 0.4, y: 1.6, w: 9.2, h: 0.55, fontSize: 10.5, color: C.muted, fit: "shrink" });
        var ks = S.stats.map(function (k) { return pick(D, k); }).filter(Boolean).slice(0, 4), w = (9.2 - 0.15 * (ks.length - 1)) / ks.length;
        ks.forEach(function (k, i) { tile(pres, s, 0.4 + i * (w + 0.15), 2.25, w, 1.25, k.value, k.label, k.note, i === 0); });
        // Category knowledge only: the market and the buyers (no media advice here; the plan comes in "How to reach them")
        [["The market", S.market], ["Who's buying, and why", S.buyers]].map(function (col) { return [col[0], D.print ? col[1] : col[1].filter(function (b) { return !/newspaper|e-edition/i.test(b); })]; }).forEach(function (col, i) {
          var x = 0.4 + i * 4.7;
          panel(pres, s, x, 3.68, 4.5, 2.82);
          T(s, col[0].toUpperCase(), { x: x + 0.18, y: 3.8, w: 4.15, h: 0.24, fontSize: 9.5, bold: true, color: C.teal, charSpacing: 1 });
          T(s, bullets(col[1].slice(0, 4)), { x: x + 0.18, y: 4.1, w: 4.15, h: 2.3, fontSize: 11, paraSpaceAfter: 5, fit: "shrink" });
        });
        source(s, "Source: Adtaxi Category Outlook, " + catName(D) + ", " + D.ol.edition + " (data as of " + D.ol.asOf + "): " + S.sources);
      } },
    { id: "timing", sec: "category", name: "When customers buy", line: "Sales peaks by month", ok: function (D) { return !!(D.series || D.drivers.length); },
      preview: function (D) {
        if (!D.series) return "<b>When customers buy</b><span>" + esc(D.drivers[0].text) + "</span>";
        var v = D.series.index, mn = Math.min.apply(null, v), mx = Math.max.apply(null, v);
        return "<b>When customers buy</b><div class='fp-bars'>" + v.map(function (x) { return "<i style='height:" + Math.round(20 + (x - mn) / Math.max(1, mx - mn) * 80) + "%'></i>"; }).join("") + "</div>";
      },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var S = D.series;
        head(s, "When customers buy", S ? "U.S. " + (S.kind === "online" ? "visits to " : "") + S.label.replace(/\s*\(.*\)$/, "").toLowerCase().replace(/^building mat\./, "building materials") + ", typical month = 100" : "Documented seasonal patterns in this category");
        var y = 1.9;
        if (S) {
          var v = S.index, mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), top = v.map(function (x, i) { return i; }).sort(function (a, b) { return v[b] - v[a]; }).slice(0, 3);
          var bw = 0.6, gap = (9.2 - 12 * bw) / 11, bottom = 4.55;
          v.forEach(function (x, i) {
            var h = 0.35 + (x - mn) / Math.max(1, mx - mn) * 2.1, xx = 0.4 + i * (bw + gap), hot = top.indexOf(i) >= 0;
            rect(pres, s, xx, bottom - h, bw, h, hot ? C.teal : C.mint);
            T(s, String(Math.round(x)), { x: xx - 0.1, y: bottom - h - 0.26, w: bw + 0.2, h: 0.24, fontSize: 9, bold: hot, color: hot ? C.teal : C.muted, align: "center" });
            T(s, MONTHS[i], { x: xx - 0.1, y: bottom + 0.05, w: bw + 0.2, h: 0.24, fontSize: 10, bold: hot, align: "center" });
          });
          var peaks = top.slice().sort(function (a, b) { return a - b; });
          var starts = peaks.filter(function (i) { return peaks.indexOf((i + 11) % 12) < 0; }).map(function (i) { return MONTHS_LONG[(i + 11) % 12]; });
          T(s, [{ text: "Peak months: ", options: { bold: true } }, { text: peaks.map(function (i) { return MONTHS_LONG[i]; }).join(", ") + ". " }, { text: "Start campaigns in " + starts.join(" and ") + ", a month ahead.", options: { bold: true, color: C.teal } }],
            { x: 0.4, y: 4.95, w: 9.2, h: 0.4, fontSize: 13, fit: "shrink" });
          y = 5.45;
        }
        if (D.drivers.length) {
          var dr = D.drivers.slice(0, S ? 2 : 6);
          T(s, bullets(dr.map(function (x) { return (x.applies ? x.applies + ": " : "") + x.text; })), { x: 0.4, y: y, w: 9.2, h: 6.5 - y, fontSize: 11, paraSpaceAfter: 3, fit: "shrink" });
        }
        source(s, "Source: " + (D.timingSrc ? D.timingSrc.label : "") + (D.drivers.length ? (D.timingSrc ? "; " : "") + D.drivers.slice(0, S ? 2 : 6).map(function (x) { return x.src; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join("; ") : "") + ".");
      } },
    { id: "prop1", sec: "market", name: "Proposal: trade area", line: "The proposal's first slide", ok: function () { return true; },
      preview: function (D) { return "<b>Proposal 1</b><span>Your trade area, top ZIPs" + (D.ctx.competitors.length ? " and competitors" : "") + "</span>"; },
      draw: function (pres, D, n) { P.slideMarket(pres, D.ctx, n); } },
    { id: "zips", sec: "market", name: "Top ZIPs", line: "Where prospects are concentrated", ok: function (D) { return D.rows.length > 1; },
      preview: function (D) { return "<b>Top ZIPs</b>" + topZips(D).slice(0, 4).map(function (r) { return "<p><span>" + r.zip + " " + esc(r.town) + "</span><i>" + (r.score != null ? Math.round(r.score) : r.idx != null ? Math.round(r.idx) : "") + "</i></p>"; }).join(""); },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var top = topZips(D), tot = D.ctx.stats.aud || 1, sc = top.some(function (r) { return r.score != null; });
        head(s, "Where your prospects are concentrated", "Top " + top.length + " of " + D.rows.length + " ZIPs, ranked by " + (sc ? "Score (audience size and concentration)" : "index"));
        var hdr = { bold: true, color: C.white, fill: { color: C.gray }, fontSize: 10 }, R = function (t) { return { text: t, options: { align: "right" } }; };
        var rows = [[{ text: "#", options: hdr }, { text: "ZIP", options: hdr }, { text: "Town", options: hdr }, { text: "Prospects", options: Object.assign({ align: "right" }, hdr) }, { text: "Share of area", options: Object.assign({ align: "right" }, hdr) }, { text: "Index", options: Object.assign({ align: "right" }, hdr) }].concat(sc ? [{ text: "Score", options: Object.assign({ align: "right" }, hdr) }] : [])];
        var cum = 0;
        top.forEach(function (r, i) { cum += r.aud || 0; rows.push([String(i + 1), r.zip, r.town || "", R(nf(r.aud || 0)), R(pct((r.aud || 0) / tot, 1)), R(r.idx == null ? "—" : nf(r.idx))].concat(sc ? [R(r.score == null ? "—" : nf(r.score))] : [])); });
        s.addTable(rows, { x: 0.4, y: 1.9, w: 9.2, colW: sc ? [0.45, 0.85, 2.9, 1.35, 1.35, 1.1, 1.2] : [0.5, 0.95, 3.45, 1.5, 1.5, 1.3], fontFace: FONT, fontSize: 10.5, color: C.ink, border: { type: "solid", pt: 0.5, color: C.line }, rowH: 0.36, margin: [0.04, 0.08, 0.04, 0.08] });
        T(s, [{ text: "These " + top.length + " ZIPs hold " + pct(cum / tot) + " of the trade area's " + D.ctx.audienceNoun + ". ", options: { bold: true, color: C.teal } }, { text: "The plan concentrates spend where prospects are densest." }],
          { x: 0.4, y: 1.95 + 0.36 * rows.length + 0.15, w: 9.2, h: 0.5, fontSize: 12, fit: "shrink" });
      } },
    { id: "prospects", sec: "prospects", name: "Prospect profile", line: "Primary, secondary and tertiary prospects", ok: function (D) { return !!(D.tiers && D.tierCounts && D.tierCounts[0].n); },
      preview: function (D) { return "<b>Your best prospects</b>" + D.tiers.tiers.map(function (t, i) { var c = D.tierCounts[i]; return "<p><span>" + t.tier + "</span><i>" + (c.n != null ? approx(c.n) : "—") + "</i></p>"; }).join("") + (D.ctx.buyers ? "<p><span>Likely to buy this year</span><i>" + (D.ctx.buyers.lo != null ? nf(D.ctx.buyers.lo) + "\u2013" + nf(D.ctx.buyers.hi) : "~" + nf(D.ctx.buyers.n)) + "</i></p>" : ""); },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var tiers = D.tiers.tiers, cols = [C.teal, "3A9E8F", "7CC3B6"];
        head(s, "Your best prospects, in order", D.service + " · counted in your trade area");
        var LB = D.ctx.buyers, y = 1.9, h = LB ? 1.12 : 1.5, k = h / 1.5;
        tiers.forEach(function (t, i) {
          var c = D.tierCounts[i], yy = y + i * (h + 0.12);
          rect(pres, s, 0.4, yy, 9.2, h, C.band, 0.06); rect(pres, s, 0.4, yy, 0.16, h, cols[i]);
          T(s, t.tier.toUpperCase(), { x: 0.75, y: yy + 0.12 * k, w: 2.2, h: 0.24, fontSize: 9, bold: true, color: cols[i], charSpacing: 1 });
          T(s, t.desc, { x: 0.75, y: yy + 0.38 * k, w: 5.6, h: 0.45, fontSize: 14, bold: true, fit: "shrink" });
          T(s, i ? t.why : "The audience most likely to buy now.", { x: 0.75, y: yy + 0.95 * k, w: 5.6, h: 0.32, fontSize: 11, color: C.muted, fit: "shrink" });
          T(s, c.n != null ? nf(c.n) : "—", { x: 6.5, y: yy + 0.35 * k, w: 2.95, h: 0.55, fontSize: 26, bold: true, color: cols[i], align: "right" });
          T(s, D.unit + (c.share != null ? ", " + pct(c.share, 1) + " of the area" : ""), { x: 6.5, y: yy + 0.92 * k, w: 2.95, h: 0.28, fontSize: 10, color: C.muted, align: "right" });
        });
        // The profile counts are everyone who fits; the sales-based estimate is how many are likely to buy this year
        if (LB) {
          var yb = y + 3 * (h + 0.12) + 0.04;
          rect(pres, s, 0.4, yb, 9.2, 0.78, C.teal);
          T(s, "LIKELY TO BUY IN THE NEXT 12 MONTHS", { x: 0.6, y: yb + 0.1, w: 5.6, h: 0.22, fontSize: 8.5, bold: true, color: "BFE3DC", charSpacing: 1 });
          T(s, "Not everyone who fits the profile is shopping now. Based on actual sales, this many in your trade area are likely to buy this year.", { x: 0.6, y: yb + 0.34, w: 5.7, h: 0.42, fontSize: 10.5, color: C.white, fit: "shrink" });
          T(s, LB.lo != null ? nf(LB.lo) + "\u2013" + nf(LB.hi) : "~" + nf(LB.n), { x: 6.5, y: yb + 0.12, w: 2.95, h: 0.5, fontSize: 24, bold: true, color: C.white, align: "right", fit: "shrink" });
        }
        source(s, "Counts: Census ACS 5-year estimates and Adtaxi models for the ZIPs in the trade area. Tiers: Adtaxi, from Scarborough and AdMall category research." + (tiers.some(function (t) { return t.overlap; }) ? " Some tiers overlap." : "") + (LB ? " Likely to buy: " + LB.text + "." : ""));
      } },
    { id: "media", sec: "prospects", name: "How buyers use media", line: "Category media habits", ok: function (D) { return !!D.slideCat; },
      img: function (D) { return SL + D.slideCat + "-media.png"; },
      draw: function (pres, D, n, a) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n);
        head(s, "How " + catName(D).toLowerCase() + " buyers use media", "Reach of each medium among category buyers (national)"); picture(s, a, 0.4, 1.85, 9.2, 5.1);
      } },
    { id: "news", sec: "prospects", name: "Newspaper and your prospects", line: "Newspaper reach map beside the prospect map", ok: function (D) { return D.print && !!(D.nvp && D.nvp.map && D.ctx.mapPng); },
      preview: function (D) { var v = D.nvp; return "<b>" + esc(newsHead(v)[0]) + "</b><div class='fp-kpis'><span><i>" + (v.index ? Math.round(v.index) : "—") + "</i>reach index in best-prospect ZIPs</span></div>"; },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var v = D.nvp, h = newsHead(v);
        head(s, h[0], h[1]);
        var w = 4.3, mh = w * 0.75, y = 1.9;
        [[D.ctx.mapPng, "Your prospects", "ZIPs shaded by concentration of " + D.ctx.audienceNoun + " (index vs. U.S.)"], [v.map, "Our newspaper reach", "ZIPs shaded by share of households our papers reach (" + (v.ch === "print" ? "print" : "print, e-edition and web") + "), highest to lowest fifth"]].forEach(function (m, i) {
          var x = 0.4 + i * (w + 0.6);
          T(s, m[1], { x: x, y: y, w: w, h: 0.3, fontSize: 13, bold: true, color: i ? C.orange : C.teal });
          rect(pres, s, x, y + 0.35, w, mh, C.line); s.addImage({ data: m[0], x: x + 0.02, y: y + 0.37, w: w - 0.04, h: mh - 0.04 });
          T(s, m[2], { x: x, y: y + 0.4 + mh, w: w, h: 0.32, fontSize: 8, color: C.muted, fit: "shrink" });
        });
        if (v.index) {
          var yb = y + 0.8 + mh;
          rect(pres, s, 0.4, yb, 9.2, 0.55, v.index >= 110 ? C.teal : C.band, 0.06);
          T(s, [{ text: "Reach index " + Math.round(v.index) + ": ", options: { bold: true } }, { text: "in the " + v.nTop + " ZIPs with the most prospects (top third by " + v.by + "), our papers reach " + (v.vsRest && v.vsRest >= 1.1 ? (Math.round(v.vsRest * 10) / 10) + " times as many households, proportionally, as in the rest of the area." : v.index >= 100 ? "at least as many households, proportionally, as across the whole area." : "fewer households, proportionally, than across the whole area.") }],
            { x: 0.6, y: yb + 0.04, w: 8.8, h: 0.47, fontSize: 11.5, color: v.index >= 110 ? C.white : C.ink, valign: "middle", fit: "shrink" });
        }
        source(s, (v.papers.length ? "Papers: " + v.papers.slice(0, 6).join(", ") + (v.papers.length > 6 ? " and " + (v.papers.length - 6) + " more" : "") + ". " : "") + "Print: NMS circulation; e-edition: paid digital-only subscribers; web: Google Analytics reader households. Reach index: newspaper reach per household in the top-prospect ZIPs vs. the whole trade area (100 = the same).");
      } },
    { id: "challenges", sec: "reach", name: "Challenges and how we answer them", line: "Where jobs stall, and the response", ok: function (D) { return !!(D.ol && D.ol.challenges); },
      preview: function (D) { var X = D.ol.challenges; return "<b>" + esc(X.headline) + "</b>" + X.rows.map(function (r) { return pick(D, r); }).filter(Boolean).slice(0, 4).map(function (r) { return "<p><span>" + esc(r.challenge) + "</span></p>"; }).join(""); },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var X = D.ol.challenges;
        head(s, X.headline, X.lead);
        var hdr = { bold: true, color: C.white, fill: { color: C.gray }, fontSize: 10.5 };
        var rows = [[{ text: "Challenge", options: hdr }, { text: "What's happening", options: hdr }, { text: "How we answer it", options: Object.assign({}, hdr, { fill: { color: C.teal } }) }]];
        X.rows.map(function (r) { return pick(D, r); }).filter(Boolean).forEach(function (r) { rows.push([{ text: r.challenge, options: { bold: true } }, r.opportunity, { text: r.response, options: { color: C.teal, bold: true } }]); });
        s.addTable(rows, { x: 0.4, y: 1.95, w: 9.2, colW: [1.9, 3.6, 3.7], fontFace: FONT, fontSize: 10.5, color: C.ink, border: { type: "solid", pt: 0.5, color: C.line }, margin: [0.08, 0.1, 0.08, 0.1], valign: "middle" });
        var labels = D.ctx.plan.map(function (p) { return p.label.replace(/ \(.*\)$/, ""); });
        if (labels.length) {
          rect(pres, s, 0.4, 5.55, 9.2, 0.7, C.teal, 0.06);
          T(s, [{ text: "Your plan puts this to work: ", options: { bold: true } }, { text: labels.join(", ") + ", " + money(D.ctx.total) + " a month." }], { x: 0.6, y: 5.6, w: 8.8, h: 0.6, fontSize: 12, color: C.white, valign: "middle", fit: "shrink" });
        }
        source(s, "Source: Adtaxi Category Outlook, " + catName(D) + ", " + D.ol.edition + ": " + X.sources);
      } },
    { id: "adresp", sec: "reach", name: "How they respond to ads", line: "Ad response by medium", ok: function (D) { return !!D.adSub; },
      preview: function (D) { return "<b>Which ads move them</b>" + adRows(D, 4).map(function (r) { return "<p><span>" + esc(adName(r[0])) + "</span><i>" + (+r[1]).toFixed(0) + "%</i></p>"; }).join(""); },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var rows = adRows(D, 8);
        head(s, "Which ads move " + D.adNoun, D.print ? "Media we offer, ranked by how much more likely they are than all U.S. adults to act on the ad" : "Acted on an ad in the past 30 days, by digital medium, vs. all U.S. adults");
        rect(pres, s, 0.4, 1.92, 0.22, 0.16, C.teal); T(s, D.adNoun.charAt(0).toUpperCase() + D.adNoun.slice(1), { x: 0.68, y: 1.88, w: 4, h: 0.24, fontSize: 9.5 });
        rect(pres, s, 4.9, 1.92, 0.22, 0.16, C.line); T(s, "All U.S. adults", { x: 5.18, y: 1.88, w: 3, h: 0.24, fontSize: 9.5 });
        var mx = Math.max.apply(null, rows.map(function (r) { return Math.max(+r[1], +(r[2] || 0)); }).concat([1])), rh = Math.min(0.4, (D.print ? 2.85 : 3.2) / rows.length), lw = 2.3, maxW = 5.6;
        rows.forEach(function (r, i) {
          var y = 2.3 + i * rh, w1 = Math.max(0.02, r[1] / mx * maxW), w2 = r[2] ? Math.max(0.02, r[2] / mx * maxW) : 0, lift = r[2] ? Math.round((r[1] / r[2] - 1) * 100) : null;
          T(s, adName(r[0]), { x: 0.4, y: y, w: lw - 0.1, h: rh - 0.06, fontSize: 11.5, bold: i < 3 || (D.print && NEWS_AD.test(r[0])), valign: "middle" });
          var np = D.print && NEWS_AD.test(r[0]);
          rect(pres, s, 0.4 + lw, y + 0.05, w1, 0.18, np ? C.orange : C.teal);
          if (w2) rect(pres, s, 0.4 + lw, y + 0.24, w2, 0.1, C.line);
          T(s, (+r[1]).toFixed(1) + "%" + (lift != null ? "  (" + (lift >= 0 ? "+" : "") + lift + "%)" : ""), { x: 0.5 + lw + w1, y: y, w: 1.4, h: 0.28, fontSize: 9.5, bold: true, color: np ? C.orange : C.teal, valign: "middle" });
        });
        // Why it matters: newspaper's standing (Print & Digital), streaming's share of TV viewing (when the plan has
        // CTV or YouTube) and newspaper reliance (Print & Digital), in place of the slides those points used to have
        var pts = [], srcs = [];
        if (D.print) {
          var all = adRows(D), nr = all.filter(function (r) { return NEWS_AD.test(r[0]) && /print, online/i.test(r[0]); })[0] || all.filter(function (r) { return NEWS_AD.test(r[0]); })[0];
          if (nr) {
            var lr = all.indexOf(nr) + 1, L = Math.round(lift(nr) * 100);
            pts.push([{ text: "Newspaper: ", options: { bold: true, color: C.orange } }, { text: (+nr[1]).toFixed(1) + "% of " + D.adNoun + " acted on a newspaper ad, " + (L >= 0 ? "+" : "") + L + "% vs. all adults" + (lr === 1 ? ", the biggest lift of the media we offer." : lr > 0 && lr <= 3 ? ", #" + lr + " of " + all.length + " for lift among the media we offer." : ".") }]);
          }
          pts.push([{ text: "Trusted locally: ", options: { bold: true, color: C.orange } }, { text: "7 in 10 U.S. adults rely on their newspaper, in print and digital, across every age group." }]);
          srcs.push("Newspaper reliance: Scarborough USA+ 2026 Release 1");
        }
        if (D.planIds.indexOf("ctv") >= 0 || D.planIds.indexOf("youtube") >= 0) {
          pts.push([{ text: "Streaming TV: ", options: { bold: true, color: C.teal } }, { text: "streaming now holds the largest share of TV-set viewing, ahead of cable and broadcast, and it can be targeted to your trade area's ZIPs." }]);
          srcs.push("TV viewing: Nielsen The Gauge\u2122");
        }
        if (pts.length) {
          var yb = 2.3 + rows.length * rh + 0.1, bh = 0.2 + pts.length * 0.3;
          rect(pres, s, 0.4, yb, 9.2, bh, D.print ? "FDF1E3" : C.band, 0.06);
          T(s, pts.map(function (p, i) { return p.map(function (r, j) { return { text: r.text, options: Object.assign({}, r.options, j === p.length - 1 && i < pts.length - 1 ? { breakLine: true } : {}) }; }); }).reduce(function (a, b) { return a.concat(b); }, []),
            { x: 0.55, y: yb + 0.08, w: 8.9, h: bh - 0.14, fontSize: 10.5, valign: "middle", paraSpaceAfter: 3, fit: "shrink" });
        }
        source(s, "Source: 2026 AudienceSCAN®. Percent of " + D.adNoun + " who took action after seeing or hearing an ad in each medium in the past 30 days; in parentheses, the difference vs. all U.S. adults." + (D.print ? " Media Adtaxi and our newspapers offer; others (movie theater, magazine, podcast, radio, outdoor, TV) not shown." : "") + (srcs.length ? " " + srcs.join(". ") + "." : ""));
      } },
    { id: "prop2", sec: "reach", name: "Proposal: investment", line: "Monthly investment and targeted impressions", ok: function (D) { return D.ctx.plan.length > 0; },
      preview: function (D) { return "<b>Proposal 2</b><span>" + money(D.ctx.total) + "/mo · package summary</span>"; },
      draw: function (pres, D, n) { P.slideInvestment(pres, D.ctx, n); } },
    { id: "expect", sec: "reach", name: "What to expect", line: "Estimated delivery and category benchmarks", ok: function (D) { return D.ctx.plan.length > 0; },
      preview: function (D) { var t = P.totals(D.ctx.plan); return "<b>What to expect</b><div class='fp-kpis'><span><i>" + approx(t.impr) + "</i>impressions</span>" + (t.leads ? "<span><i>" + approx(t.leads) + "</i>leads</span>" : "<span><i>" + approx(t.clicks) + "</i>clicks</span>") + "</div>"; },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var x = D.ctx, t = P.totals(x.plan), rf = P.reachFreq(t.impr, x.stats.planAud || x.stats.aud), B = D.bench, E = window.AdtaxiPlan && window.AdtaxiPlan.EST || {};
        head(s, "What to expect each month", "Planning estimates for this plan, and how campaigns in this category typically perform");
        kicker(s, "Your plan (estimated monthly)", 1.88);
        // Only figures this plan actually produces: an awareness plan has no click or lead estimates, so it shows video views, frequency or CPM instead of blanks
        var tl = [[t.impr ? approx(t.impr) : "—", "Targeted impressions"], [rf ? approx(rf.reach) : "—", "People reached", rf ? pct(rf.share) + " of the audience" : ""]];
        if (t.clicks) tl.push([approx(t.clicks), "Clicks", t.cpc ? "$" + t.cpc.toFixed(2) + " per click" : ""]);
        if (t.leads) tl.push([approx(t.leads), "Leads", t.cpl ? money(t.cpl) + " per lead (Search & Meta)" : "Search & Meta"]);
        [t.views ? [approx(t.views), "Completed video views", "Streaming TV and online video"] : null, rf ? ["~" + (Math.round(rf.freq * 10) / 10) + "x", "Average frequency", "Times each person sees an ad, per month"] : null,
          t.cpm ? ["$" + t.cpm.toFixed(2), "Average CPM", "Cost per 1,000 targeted impressions"] : null].forEach(function (x) { if (x && tl.length < 4) tl.push(x); });
        var w = (9.2 - 0.15 * (tl.length - 1)) / tl.length;
        tl.forEach(function (a, i) { tile(pres, s, 0.4 + i * (w + 0.15), 2.15, w, 1.3, a[0], a[1], a[2] || "", i === 0); });
        kicker(s, "Category benchmarks" + (B && B.label ? ": " + B.label : ""), 3.7);
        var hdr = { bold: true, color: C.white, fill: { color: C.gray }, fontSize: 10 }, r = function (v) { return { text: v, options: { align: "right" } }; };
        var rows = [[{ text: "Platform", options: hdr }, { text: "Measure", options: hdr }, { text: "Typical", options: Object.assign({ align: "right" }, hdr) }]];
        if (B && B.search) { rows.push(["Google Search", "Click-through rate", r(B.search.ctr + "%")]); rows.push(["", "Cost per click", r("$" + B.search.cpc.toFixed(2))]); if (B.search.cpl) rows.push(["", "Cost per lead", r(money(B.search.cpl))]); }
        if (B && B.socialTraffic && B.socialTraffic.ctr != null) rows.push(["Meta (Facebook & Instagram)", "Click-through rate", r(B.socialTraffic.ctr + "%")]);
        if (B && B.socialLeads && B.socialLeads.cpl) rows.push(["", "Cost per lead", r(money(B.socialLeads.cpl))]);
        if (E.ctr) rows.push(["Display", "Click-through rate", r((E.ctr * 100).toFixed(2) + "%")]);
        if (E.vcr) rows.push(["Streaming TV", "Completion rate", r((E.vcr * 100).toFixed(1) + "%")]);
        if (D.print && D.nvp && D.nvp.index) rows.push([{ text: "Newspaper (print, e-edition, web)", options: { bold: true, color: C.orange } }, "Reach index in your best-prospect ZIPs", { text: String(Math.round(D.nvp.index)), options: { align: "right", bold: true, color: C.orange } }]);
        s.addTable(rows, { x: 0.4, y: 3.97, w: 9.2, colW: [3.4, 3.4, 2.4], fontFace: FONT, fontSize: 10, color: C.ink, border: { type: "solid", pt: 0.5, color: C.line }, rowH: 0.27, margin: [0.03, 0.08, 0.03, 0.08] });
        source(s, "Estimates, not guarantees. Search and Meta: WordStream 2026 benchmarks (U.S. medians). Display: open-exchange benchmark. Streaming TV: Innovid. Reach is modeled.");
      } },
    { id: "case1", sec: "reach", name: "Case study", line: "Best match for the category and plan", ok: function (D) { return D.cases.length > 0; },
      preview: function (D) { return "<b>" + esc(D.cases[0].client) + "</b><span>" + esc(D.cases[0].headline) + "</span>"; },
      pdf: function (D) { return D.caseBase + D.cases[0].file; }, draw: function (pres, D, n, a) { caseSlide(pres, D, n, a, D.cases[0]); } },
    { id: "case2", sec: "reach", name: "Case study 2", line: "Next best match", ok: function (D) { return D.cases.length > 1; },
      preview: function (D) { return "<b>" + esc(D.cases[1].client) + "</b><span>" + esc(D.cases[1].headline) + "</span>"; },
      pdf: function (D) { return D.caseBase + D.cases[1].file; }, draw: function (pres, D, n, a) { caseSlide(pres, D, n, a, D.cases[1]); } },
    { id: "measure", sec: "reach", name: "How we'll measure it", line: "The KPIs for this strategy", ok: function (D) { return !!(D.A.strat && D.A.strat.kpis); },
      preview: function (D) { return "<b>How we'll measure it</b>" + D.A.strat.kpis.map(function (k) { return "<p><span>" + esc(k[0]) + "</span></p>"; }).join(""); },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var K = D.A.strat.kpis;
        head(s, "How we'll measure success", D.A.strat.label + ": " + D.A.strat.success);
        var w = (9.2 - 0.3) / 3;
        K.slice(0, 3).forEach(function (k, i) {
          var x = 0.4 + i * (w + 0.15);
          rect(pres, s, x, 1.95, w, 2.4, i ? C.mint : C.teal, 0.08);
          T(s, String(i + 1), { x: x + 0.2, y: 2.1, w: 0.6, h: 0.5, fontSize: 24, bold: true, color: i ? C.teal : C.white });
          T(s, k[0], { x: x + 0.2, y: 2.65, w: w - 0.4, h: 0.7, fontSize: 16, bold: true, color: i ? C.ink : C.white, fit: "shrink" });
          T(s, k[1], { x: x + 0.2, y: 3.35, w: w - 0.4, h: 0.9, fontSize: 11, color: i ? C.muted : C.mint, fit: "shrink" });
        });
        kicker(s, "How you'll see it", 4.65);
        T(s, bullets(["A monthly report on each measure, by platform, against these estimates.", "Budget shifts toward the platforms and ZIPs that perform best, with the reason noted.",
          "A review after the first 90 days to confirm the plan or change course."]), { x: 0.4, y: 4.92, w: 9.2, h: 1.6, fontSize: 12, paraSpaceAfter: 5, fit: "shrink" });
      } },
    { id: "summary", sec: "close", name: "Summary", line: "The four points, with this client's numbers", ok: function () { return true; },
      preview: function () { return "<b>Summary</b><p><span>1. Your category</span></p><p><span>2. Your market</span></p><p><span>3. Your best prospects</span></p><p><span>4. How to reach them</span></p>"; },
      draw: function (pres, D, n) {
        var s = pres.addSlide(); P.frame(pres, s, D.ctx, n); var x = D.ctx, t = P.totals(x.plan), rf = P.reachFreq(t.impr, x.stats.planAud || x.stats.aud);
        head(s, "Summary", x.client + " · " + D.service);
        var S = D.spend, ser = D.series, peak = null;
        if (ser) { var v = ser.index; peak = v.map(function (a, i) { return i; }).sort(function (a, b) { return v[b] - v[a]; }).slice(0, 3).sort(function (a, b) { return a - b; }).map(function (i) { return MONTHS_LONG[i]; }); }
        var items = [
          ["We know your category", (D.spot && D.spot.stats[0] ? D.spot.stats[0].value + " " + D.spot.stats[0].note.replace(/\s*\([^)]*\)\s*$/, "") : D.ol && D.ol.summary ? D.ol.summary.headline.replace(/\.$/, "") : S && S.digital && !S.noTotal ? S.label + " advertisers will put " + pct(S.digital / (S.digital + (S.traditional || 0))) + " of their ad budgets into digital in 2026" : catName(D) + " customers research before they buy") + (peak ? "; sales peak in " + peak.join(", ") + "." : ".")],
          ["We know your market", nf(x.stats.aud) + " " + x.audienceNoun + " " + x.place.replace(/^Within/, "within") + (x.stats.idx ? ", index " + nf(x.stats.idx) + " vs. the U.S." : ".")],
          ["We know your best prospects", (D.tiers && D.tierCounts && D.tierCounts[0].n ? nf(D.tierCounts[0].n) + " primary prospects: " + D.tiers.tiers[0].desc.charAt(0).toLowerCase() + D.tiers.tiers[0].desc.slice(1) : "The " + x.audienceNoun + " most likely to buy, mapped ZIP by ZIP") +
            (x.buyers ? "; about " + (x.buyers.lo != null ? nf(x.buyers.lo) + "\u2013" + nf(x.buyers.hi) : nf(x.buyers.n)) + " likely to buy in the next 12 months" : "") +
            (D.print && D.nvp && D.nvp.index ? "; newspaper reach index " + Math.round(D.nvp.index) + " in the ZIPs where they're concentrated." : D.print && D.tierCounts && D.tierCounts[0].news ? "; newspaper reach index " + Math.round(D.tierCounts[0].news) + "." : ".")],
          ["We know how to reach them", x.strategy.label + ": " + money(x.total) + " a month across " + x.plan.length + " platform" + (x.plan.length === 1 ? "" : "s") + (t.impr ? ", about " + approx(t.impr) + " targeted impressions" : "") + (rf ? " reaching ~" + approx(rf.reach) + " people" : "") + " a month."]];
        items.forEach(function (it, i) {
          var y = 1.95 + i * 1.18;
          rect(pres, s, 0.4, y, 9.2, 1.05, i % 2 ? C.white : C.band, 0.06);
          rect(pres, s, 0.6, y + 0.27, 0.5, 0.5, C.teal, 0.25); T(s, String(i + 1), { x: 0.6, y: y + 0.27, w: 0.5, h: 0.5, fontSize: 18, bold: true, color: C.white, align: "center", valign: "middle" });
          T(s, it[0], { x: 1.3, y: y + 0.1, w: 8.1, h: 0.35, fontSize: 15, bold: true, color: C.teal });
          T(s, it[1], { x: 1.3, y: y + 0.45, w: 8.1, h: 0.55, fontSize: 11.5, fit: "shrink" });
        });
      } },
    { id: "next", sec: "close", name: "Next steps", line: "How to start, and the rep's contact details", ok: function () { return true; },
      preview: function (D) { return '<div class="fp-dark fp-teal"><b>Next steps</b><span>' + esc(D.rep.name || D.brand) + "</span></div>"; },
      draw: function (pres, D) {
        var s = pres.addSlide(); s.background = { color: C.teal };
        T(s, "Next steps", { x: 0.8, y: 0.9, w: 8.4, h: 0.8, fontSize: 36, bold: true, color: C.white });
        var ser = D.series, start = null;
        if (ser) { var v = ser.index, top = v.map(function (a, i) { return i; }).sort(function (a, b) { return v[b] - v[a]; })[0]; start = MONTHS_LONG[(top + 11) % 12]; }
        T(s, bullets(["Confirm the plan and the monthly budget", "Choose a start date" + (start ? " (ahead of the " + MONTHS_LONG[(MONTHS_LONG.indexOf(start) + 1) % 12] + " peak, start by " + start + ")" : ""),
          "Creative, tracking and launch", "First report 30 days after launch"], { color: C.white }), { x: 0.8, y: 2.0, w: 8.4, h: 2.8, fontSize: 18, paraSpaceAfter: 10, color: C.white });
        rect(pres, s, 0.8, 5.2, 8.4, 0.02, C.mint);
        T(s, [D.rep.name || D.brand, D.rep.email, D.rep.name ? D.brand : ""].filter(Boolean).join("  ·  "), { x: 0.8, y: 5.4, w: 8.4, h: 0.45, fontSize: 16, bold: true, color: C.white });
        if (D.ctx.logoPng) { var a = D.ctx.logoAspect || 1, h = a > 1.2 ? Math.min(0.7, 2.6 / a) : 0.9; rect(pres, s, 9.2 - h * a - 0.2, 6.3 - 0.1, h * a + 0.2, h + 0.2, C.white, 0.06); s.addImage({ data: D.ctx.logoPng, x: 9.2 - h * a - 0.1, y: 6.3, w: h * a, h: h }); }
      } }
  ];
  // Channel suggestions for a tier: digital-only in the Digital view; in Print & Digital, newspaper is listed where the
  // tier's newspaper reach index is 100 or more
  function tierChannels(D, t, c) {
    var list = String(t.channels || "").split(/,\s*/).filter(Boolean);
    if (!D.print) { list = list.filter(function (x) { return !/newspaper|print/i.test(x); }); if (list.length < 3) ["Search", "Social", "Display", "YouTube"].forEach(function (x) { if (list.length < 3 && list.indexOf(x) < 0) list.push(x); }); }
    else if (c && c.news != null && c.news >= 100 && !list.some(function (x) { return /newspaper/i.test(x); })) list.push("Newspaper");
    return list.join(", ");
  }
  function newsHead(v) {
    if (v.index >= 110) return ["Our newspapers reach more of your best prospects", "Where your prospects are concentrated, our papers reach more of the households"];
    if (v.index >= 95) return ["Our newspapers cover your best prospects", "Newspaper reach holds up in the ZIPs where your prospects are concentrated"];
    return ["Where your prospects are, and where our newspapers reach", "Prospect concentration and newspaper reach, ZIP by ZIP"];
  }
  // The agenda; active = the section about to start (0-3), shown in bold with the rest grayed (section dividers), -1 = all
  var AGENDA_SECS = ["category", "market", "prospects", "reach"];
  function agendaItems(D) {
    return [["We know your category", "Where it's headed, the trade itself and when customers buy"],
      ["We know your market", "Your trade area and where prospects are concentrated"],
      ["We know your best prospects", "Who they are, how many live in your trade area, how they use media" + (D.print ? " and how our newspapers reach them" : "")],
      ["We know how to reach them", "The challenges, which ads move them, the plan, what to expect and proof it works"],
      ["Summary and next steps", "What we heard and how we'd start"]];
  }
  function agendaSlide(pres, D, n, active) {
    var s = pres.addSlide(); P.frame(pres, s, D.ctx, n);
    head(s, "Today's conversation", D.service + " · " + (D.ctx.placeShort || D.ctx.place));
    var y = 1.95;
    if (D.goal) { rect(pres, s, 0.4, y, 9.2, 0.75, C.mint, 0.06); T(s, [{ text: "Your goal: ", options: { bold: true, color: C.teal } }, { text: D.goal }], { x: 0.6, y: y + 0.1, w: 8.8, h: 0.55, fontSize: 16, valign: "middle", fit: "shrink" }); y += 1.0; }
    var items = agendaItems(D), h = (6.8 - y) / items.length;
    items.forEach(function (it, i) {
      var yy = y + i * h, on = active < 0 || i === active, dim = "A6B1BC";
      rect(pres, s, 0.4, yy + 0.08, 0.5, 0.5, on ? (i < 4 ? C.teal : C.gray) : C.line, 0.25);
      T(s, String(i + 1), { x: 0.4, y: yy + 0.08, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: on ? C.white : dim, align: "center", valign: "middle" });
      T(s, it[0], { x: 1.1, y: yy + 0.04, w: 8.4, h: 0.34, fontSize: active === i ? 18 : 16, bold: true, color: on ? (active === i ? C.teal : C.ink) : dim });
      T(s, it[1], { x: 1.1, y: yy + 0.38, w: 8.4, h: 0.3, fontSize: 11, color: on ? C.muted : "C3CBD3" });
    });
  }
  // Outlook items marked news: the Digital view uses their digital alternative, or leaves them out
  function pick(D, it) { return !it ? null : it.news && !D.print ? it.digitalAlt || null : it; }
  function topZips(D) {
    var sc = D.rows.some(function (r) { return r.score != null; });
    return D.rows.filter(function (r) { return (r.pop || 0) >= 1000 && (sc ? r.score != null : r.idx != null); })
      .sort(function (a, z) { return sc ? (z.score - a.score) || (z.aud - a.aud) : (z.idx - a.idx) || (z.aud - a.aud); }).slice(0, 10);
  }
  // Top media by response; in Print & Digital the newspaper rows always make the list
  var NEWS_AD = /newspaper/i;
  var TRAD_AD = /newspaper|radio|magazine|traditional|mailbox|outdoor|billboard|theater|circular|direct mail|yellow pages/i;
  // Media we sell (Print & Digital view): streaming TV, social, search, display and mobile, online video, and newspaper (incl. inserts)
  var SOLD_AD = /streaming tv|social|search|display|mobile phone app|before or during the video|newspaper/i;
  function lift(r) { return r[2] ? r[1] / r[2] - 1 : null; }
  // Short names for AudienceSCAN's media descriptions, so each fits on one line
  var AD_SHORT = [[/circular|insert/i, "Newspaper inserts"], [/newspaper/i, "Newspaper (print or digital)"], [/streaming tv/i, "Streaming TV"],
    [/before or during the video/i, "Online video"], [/online display/i, "Display"], [/social network/i, "Social"], [/search results/i, "Search"],
    [/mobile phone app|text message/i, "Mobile app or text"], [/emailed|email/i, "Email"], [/text link/i, "Text links"], [/podcast/i, "Podcasts"],
    [/television|cable or satellite/i, "TV"], [/radio/i, "Radio"], [/magazine/i, "Magazines"], [/billboard|outdoor/i, "Outdoor"], [/theater/i, "Movie theaters"], [/mailbox|direct mail/i, "Direct mail"]];
  function adName(t) { for (var i = 0; i < AD_SHORT.length; i++) if (AD_SHORT[i][0].test(t)) return AD_SHORT[i][1]; return t; }
  // Digital view: digital media, ranked by the share who acted. Print & Digital: the media we sell, ranked by lift over all adults.
  function adRows(D, k) {
    var all = D.adSub.rows.slice();
    if (D.print) all = all.filter(function (r) { return SOLD_AD.test(r[0]) && r[2]; }).sort(function (a, z) { return lift(z) - lift(a); });
    else all = all.filter(function (r) { return !TRAD_AD.test(r[0]); }).sort(function (a, z) { return z[1] - a[1]; });
    return k ? all.slice(0, k) : all;
  }
  var CH_NAMES = { search: "Paid search", social: "Paid social (Meta)", display: "Programmatic display", ctv: "Streaming TV (CTV)", youtube: "YouTube", tiktok: "TikTok",
                   snapchat: "Snapchat", retarget: "Retargeting", shopping: "Shopping ads", audio: "Streaming audio", dooh: "Digital out-of-home", linkedin: "LinkedIn", email: "Email", news: "Newspaper" };
  // A case study: a landscape page reads well full-width; a portrait page would print too small to read, so the slide
  // gives the results in large type with the channels used, and shows the page itself beside them
  function caseSlide(pres, D, n, a, it) {   // the case study page itself, as large as the slide allows, not reformatted
    var s = pres.addSlide(); s.background = { color: C.white };
    var when = it.date ? MONTHS_LONG[(it.date % 100) - 1] + " 20" + Math.floor(it.date / 100) : "";
    if (!a) { P.frame(pres, s, D.ctx, n); head(s, "Proof: " + it.client, it.headline); return; }
    if (a.aspect >= 1.2) {   // landscape page: fill the slide
      var w = 9.8, h = w / a.aspect; if (h > 7.3) { h = 7.3; w = h * a.aspect; }
      rect(pres, s, (10 - w) / 2 - 0.02, (7.5 - h) / 2 - 0.02, w + 0.04, h + 0.04, C.line);
      s.addImage({ data: a.data, x: (10 - w) / 2, y: (7.5 - h) / 2, w: w, h: h }); return;
    }
    var ph = 7.2, pw = ph * a.aspect; if (pw > 5.9) { pw = 5.9; ph = pw / a.aspect; }
    var px = 9.85 - pw, py = (7.5 - ph) / 2, lw = px - 0.75;
    rect(pres, s, 0, 0, px - 0.2, 7.5, C.light);
    rect(pres, s, px - 0.02, py - 0.02, pw + 0.04, ph + 0.04, C.line);
    s.addImage({ data: a.data, x: px, y: py, w: pw, h: ph });
    T(s, "PROOF IT WORKS", { x: 0.4, y: 0.6, w: lw, h: 0.26, fontSize: 10, bold: true, color: C.teal, charSpacing: 1 });
    T(s, it.client, { x: 0.4, y: 0.9, w: lw, h: 1.3, fontSize: 22, bold: true, valign: "top", fit: "shrink" });
    T(s, "Adtaxi case study" + (when ? ", " + when : ""), { x: 0.4, y: 2.25, w: lw, h: 0.3, fontSize: 11, color: C.muted });
    var chs = (it.channels || []).map(function (c) { return CH_NAMES[c] || c; });
    var shared = (it.channels || []).filter(function (c) { return D.planIds.indexOf(c) >= 0 || (c === "ctv" && D.planIds.indexOf("youtube") >= 0); }).map(function (c) { return CH_NAMES[c] || c; });
    if (shared.length) {
      T(s, "ALSO IN YOUR PLAN", { x: 0.4, y: 3.0, w: lw, h: 0.26, fontSize: 10, bold: true, color: C.teal, charSpacing: 1 });
      T(s, shared.join("\n"), { x: 0.4, y: 3.3, w: lw, h: 1.6, fontSize: 14, bold: true, valign: "top", fit: "shrink" });
    } else if (chs.length) {
      T(s, "CHANNELS USED", { x: 0.4, y: 3.0, w: lw, h: 0.26, fontSize: 10, bold: true, color: C.teal, charSpacing: 1 });
      T(s, chs.join("\n"), { x: 0.4, y: 3.3, w: lw, h: 1.6, fontSize: 14, bold: true, valign: "top", fit: "shrink" });
    }
    T(s, String(n), { x: 0.4, y: 6.95, w: 0.6, h: 0.3, fontSize: 11, color: C.muted });
  }

  /* ---------- Storyboard ---------- */
  var css = ".fp-dlg{width:min(1240px,96vw);max-height:94vh;border:0;border-radius:16px;padding:0;box-shadow:0 20px 60px rgba(0,0,0,.35);color:#13263a;font-family:inherit}" +
    ".fp-dlg::backdrop{background:rgba(15,25,35,.55)}.fp-in{display:flex;flex-direction:column;max-height:94vh}" +
    ".fp-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding:16px 22px;border-bottom:1px solid #e3eaec}" +
    ".fp-hd h2{margin:0;font-size:21px}.fp-hd p{margin:3px 0 0;color:#5b6b7a;font-size:13.5px}.fp-x{background:none;border:0;font-size:28px;line-height:1;color:#5b6b7a;cursor:pointer}" +
    ".fp-body{overflow:auto;padding:14px 22px;background:#f6f9f9}.fp-sec{font-weight:700;color:#0f7a6c;font-size:13.5px;letter-spacing:.05em;text-transform:uppercase;margin:6px 0 8px}" +
    ".fp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:12px;margin-bottom:14px}" +
    ".fp-tile{position:relative;background:none;border:0;padding:0;text-align:left;cursor:pointer;font:inherit;color:inherit}" +
    ".fp-card{position:relative;aspect-ratio:4/3;background:#fff;border-radius:8px;overflow:hidden;outline:3px solid #0f7a6c;box-shadow:0 1px 4px rgba(0,0,0,.12);padding:30px 10px 8px;font-size:11px;display:flex;flex-direction:column;gap:4px}" +
    ".fp-card>b{font-size:12px;line-height:1.25;padding-right:22px}.fp-card>span,.fp-card>em{color:#5b6b7a;line-height:1.3}.fp-card em{font-style:normal;background:#e8f4f2;border-radius:4px;padding:3px 5px;color:#13263a}" +
    ".fp-card ol{margin:2px 0 0 16px;padding:0}.fp-card p{display:flex;justify-content:space-between;gap:6px;margin:0;border-bottom:1px solid #e8eef0;padding:2px 0}.fp-card p i{font-style:normal;font-weight:700;color:#0f7a6c}" +
    ".fp-card img{width:100%;height:100%;object-fit:contain;position:absolute;inset:0;background:#fff}.fp-card.fp-img{padding:0}" +
    ".fp-kpis{display:flex;gap:4px}.fp-kpis span{flex:1;background:#eef6f5;border-radius:4px;padding:4px;color:#5b6b7a;font-size:10px}.fp-kpis i{display:block;font-style:normal;font-weight:700;color:#0f7a6c;font-size:13px}" +
    ".fp-bars{display:flex;align-items:flex-end;gap:2px;flex:1}.fp-bars i{flex:1;background:#0f7a6c;border-radius:2px 2px 0 0}" +
    ".fp-pairs p{display:grid;grid-template-columns:62px 1fr;row-gap:1px;border:0}.fp-pairs i,.fp-pairs u{grid-column:2;height:4px;border-radius:2px;background:#4d4d4d;text-decoration:none;display:block}.fp-pairs u{background:#0f7a6c}" +
    ".fp-dark{position:absolute;inset:0;background:#1a1a1a;color:#fff;padding:14px;display:flex;flex-direction:column;justify-content:center;gap:4px}.fp-dark small{color:#5fd0bd;font-size:9px;letter-spacing:.1em}.fp-dark b{font-size:15px}.fp-dark span{color:#c9d6e2}.fp-teal{background:#0f7a6c}" +
    ".fp-n{position:absolute;top:6px;left:6px;background:#13263a;color:#fff;border-radius:4px;padding:0 6px;font-size:11px;font-weight:700;z-index:2}" +
    ".fp-ck{position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:5px;background:#0f7a6c;color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center;z-index:3;box-shadow:0 1px 3px rgba(0,0,0,.3)}" +
    ".fp-cap{margin:7px 0 0;font-size:13px;font-weight:600}.fp-cap small{display:block;font-weight:400;color:#5b6b7a;font-size:12px}" +
    ".fp-tile.off .fp-card{outline:2px dashed #b8c6ca;opacity:.4}.fp-tile.off .fp-cap{opacity:.55}.fp-tile.off .fp-ck{background:#fff;border:2px solid #9fb0b5;color:transparent;box-shadow:none}" +
    ".fp-tile:focus-visible .fp-card{outline-color:#f2b705}" +
    ".fp-ft{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:12px 22px;border-top:1px solid #e3eaec;background:#fff}" +
    ".fp-ft .lnk{background:none;border:0;color:#0f7a6c;font:inherit;font-weight:600;cursor:pointer;margin-right:14px}.fp-count{color:#5b6b7a;font-size:14px}.fp-st{color:#5b6b7a;font-size:13px;margin-right:10px}" +
    ".fp-ghost{background:#fff;color:#13263a;border:1px solid #cfd9dc;border-radius:999px;padding:10px 18px;font:inherit;font-weight:600;cursor:pointer;margin-right:8px}" +
    ".fp-go{background:#0f7a6c;color:#fff;border:0;border-radius:999px;padding:11px 20px;font:inherit;font-weight:600;font-size:15px;cursor:pointer}.fp-go:disabled{background:#9fb0b5;cursor:not-allowed}";

  function open(R) {
    return gather(R).then(function (D) {
      window.AdtaxiFullPres.last = D;   // for checking what the deck was built from
      P = window.AdtaxiProposal; C = P.C; FONT = P.FONT;
      if (!document.getElementById("fp-css")) document.head.appendChild(el("style", { id: "fp-css", text: css }));
      var list = SLIDES.filter(function (d) { try { return d.ok(D); } catch (e) { return false; } });
      // Section dividers: the agenda again, with the section about to start highlighted, first in each of the four sections
      AGENDA_SECS.forEach(function (sec, k) {
        var at = -1; list.forEach(function (d, i) { if (at < 0 && d.sec === sec) at = i; });
        if (at < 0) return;
        var label = agendaItems(D)[k][0];
        list.splice(at, 0, { id: "div-" + sec, sec: sec, divider: true, name: "Section divider", line: "The agenda, with \u201c" + label + "\u201d highlighted",
          preview: function () { return "<b>Today's conversation</b><ol>" + agendaItems(D).slice(0, 4).map(function (x, i) { return "<li style='" + (i === k ? "font-weight:700;color:#0f7a6c" : "color:#a6b1bc") + "'>" + esc(x[0].replace("We know ", "")) + "</li>"; }).join("") + "</ol>"; },
          draw: function (pres, D2, n) { agendaSlide(pres, D2, n, k); } });
      });
      var on = {}; list.forEach(function (d) { on[d.id] = true; });
      var count = function () { return list.filter(function (d) { return on[d.id]; }).length; };
      var dlg = el("dialog", { class: "fp-dlg", "aria-label": "Full presentation storyboard" });
      var status = el("span", { class: "fp-st", role: "status" }), countEl = el("span", { class: "fp-count" });
      var dl = window.AdtaxiDownload.menu({ cls: "fp-go", up: true, status: status, name: "Adtaxi presentation - " + D.ctx.client.replace(/[\\\/:*?"<>|]/g, "") + " - " + new Date().toISOString().slice(0, 10),
        label: function () { var k = count(); return "Download " + k + " slide" + (k === 1 ? "" : "s"); },
        run: function (fmt) {
          var pickd = list.filter(function (d) { return on[d.id]; });
          pickd = pickd.filter(function (d) { return !d.divider || pickd.some(function (x) { return x.sec === d.sec && !x.divider; }); });
          return build(D, pickd, fmt, status);
        } });
      var dlBtn = dl.querySelector("button");
      var divBtn;
      function refresh() { var k = count(); countEl.textContent = k + " of " + list.length + " slides selected"; dl.refresh(); dlBtn.disabled = !k;
        if (divBtn) divBtn.textContent = "Section dividers: " + (list.some(function (d) { return d.divider && on[d.id]; }) ? "on" : "off"); }
      var body = el("div", { class: "fp-body" }), num = 0;
      SECTIONS.forEach(function (sec) {
        var items = list.filter(function (d) { return d.sec === sec[0]; });
        if (!items.length) return;
        body.appendChild(el("div", { class: "fp-sec", text: sec[1] }));
        var grid = el("div", { class: "fp-grid" });
        items.forEach(function (d) {
          num++;
          var card = el("div", { class: "fp-card" + (d.img || d.pdf ? " fp-img" : "") });
          if (d.img) card.appendChild(el("img", { src: d.img(D), alt: "", loading: "lazy" }));
          else if (d.pdf) card.innerHTML = "<div style=\"padding:30px 10px 8px\">" + d.preview(D) + "</div>";
          else card.innerHTML = d.preview(D);
          card.insertBefore(el("span", { class: "fp-n", text: String(num) }), card.firstChild);
          var t = el("button", { type: "button", class: "fp-tile", "aria-pressed": "true", title: "Click to leave this slide out" }, [el("span", { class: "fp-ck", text: "\u2713", "aria-hidden": "true" }), card,
            el("p", { class: "fp-cap" }, [d.name, el("small", { text: d.line })])]);
          t.addEventListener("click", function () { on[d.id] = !on[d.id]; t.classList.toggle("off", !on[d.id]); t.setAttribute("aria-pressed", String(!!on[d.id])); t.title = on[d.id] ? "Click to leave this slide out" : "Click to put this slide back"; refresh(); });
          d.tile = t; grid.appendChild(t);
        });
        body.appendChild(grid);
      });
      function setAll(v) { list.forEach(function (d) { on[d.id] = v; d.tile.classList.toggle("off", !v); d.tile.setAttribute("aria-pressed", String(v)); }); refresh(); }
      dlg.appendChild(el("div", { class: "fp-in" }, [
        el("div", { class: "fp-hd" }, [el("div", null, [el("h2", { text: "Full presentation storyboard" }),
          el("p", { text: D.ctx.client + " · " + D.service + " · " + D.ctx.strategy.label + " · " + (D.ctx.placeShort ? D.ctx.place.replace(/^Within/, "within") : D.ctx.place) + ". Click a slide to leave it out; click again to put it back." })]),
          el("button", { type: "button", class: "fp-x", "aria-label": "Close", text: "\u00d7", onclick: function () { dlg.close(); } })]),
        body,
        el("div", { class: "fp-ft" }, [el("div", null, [el("button", { type: "button", class: "lnk", text: "Select all", onclick: function () { setAll(true); } }),
          el("button", { type: "button", class: "lnk", text: "Clear all", onclick: function () { setAll(false); } }),
          divBtn = el("button", { type: "button", class: "lnk", text: "Section dividers: on", onclick: function () {
            var v = !list.some(function (d) { return d.divider && on[d.id]; });
            list.forEach(function (d) { if (d.divider) { on[d.id] = v; d.tile.classList.toggle("off", !v); d.tile.setAttribute("aria-pressed", String(v)); } }); refresh(); } }), countEl]),
          el("div", null, [status, el("button", { type: "button", class: "fp-ghost", text: "Cancel", onclick: function () { dlg.close(); } }), dl])])]));
      dlg.addEventListener("close", function () { dlg.remove(); });
      document.body.appendChild(dlg); refresh(); dlg.showModal();
    });
  }

  /* ---------- Build the deck ---------- */
  function build(D, chosen, fmt, status) {
    var pdf = fmt === "pdf";
    var libs = pdf ? [load(VENDOR + "jspdf-2.5.2.umd.min.js"), load(BASE + "proposal-pdf.js?v=20261217b")] : [load(VENDOR + "pptxgenjs-4.0.1.bundle.js")];
    status.textContent = "Gathering " + chosen.length + " slides\u2026";
    return Promise.all(libs).then(function () {
      // Pictures first: category slides and one-sheets as images, case studies' first pages drawn from their PDFs
      return Promise.all(chosen.map(function (d) {
        if (d.img) return imageData(d.img(D)).catch(function () { return null; });
        if (d.bg) return imageData(d.bg(D)).catch(function () { return null; });   // optional background: the slide is drawn without it
        if (d.pdf) return window.AdtaxiDownload.pdfPages(new URL(d.pdf(D), location.href).href).then(function (pg) { return pg[0] ? { data: pg[0].src, aspect: pg[0].w / pg[0].h } : null; }).catch(function () { return null; });
        return null;
      }));
    }).then(function (assets) {
      status.textContent = "Building the " + (pdf ? "PDF" : "slides") + "\u2026";
      var pres = pdf ? new window.AdtaxiPdfPres() : new window.PptxGenJS();
      pres.layout = "LAYOUT_4x3"; pres.author = D.brand; pres.company = D.brand; pres.title = "Presentation: " + D.ctx.client;
      var n = 0, ST = P.style || {}, keep = { mint: C.mint, band: C.band };
      var SEC_KICK = { category: "We know your category", market: "We know your market", prospects: "We know your best prospects", reach: "We know how to reach them", close: "Summary and next steps" };
      ST.outlook = true; ST.foot = "Prepared for " + D.ctx.client + (D.ctx.placeShort ? " \u00b7 " + D.ctx.placeShort : "") + " \u00b7 " + D.date + " \u00b7 Confidential";
      C.mint = "E4F1EE"; C.band = OL.panel;
      try {
        chosen.forEach(function (d, i) {
          n++;
          if ((d.img || d.pdf) && !assets[i]) { n--; return; }   // a picture that didn't load: leave the slide out rather than show a gap
          ST.kicker = /^div-|^(cover|agenda)$/.test(d.id) ? "" : SEC_KICK[d.sec] || "";
          d.draw(pres, D, n, assets[i]);
        });
      } finally { ST.outlook = false; ST.kicker = ""; ST.foot = ""; C.mint = keep.mint; C.band = keep.band; }
      var name = "Adtaxi presentation - " + D.ctx.client.replace(/[\\\/:*?"<>|]/g, "") + " - " + new Date().toISOString().slice(0, 10);
      return pdf ? pres.writeFile({ fileName: name + ".pdf" }) : P.saveCleanPptx(pres, name + ".pptx");
    });
  }

  window.AdtaxiFullPres = { open: open, SLIDES: SLIDES, _gather: gather, _build: build };
})();
