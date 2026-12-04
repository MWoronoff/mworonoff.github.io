/* Adtaxi full Presentation: an editable, widescreen PowerPoint built in the browser from a Trade area and its plan,
   in the 2026 category-report look (Poppins, black and Adtaxi teal, pale-green cards, concentric-circle cover).

   Slides, each only when its data exists:
     Cover · At a glance · The category (Nielsen Scarborough market and media slides) · How to reach them (AudienceSCAN
     ad response) · When customers buy (Timing) · Your trade area · Recommended plan · Why each platform ·
     Platform guides (Scarborough) · What results look like (benchmarks) · Proof (case studies) · Next steps · Sources

   window.AdtaxiPresentation.build(ctx, opt) returns a Promise that resolves when the file is saved.
   ctx is shared/radius.js's proposal context plus the extras in Radius.prototype.presentationContext. Uses PptxGenJS
   and shared/proposal.js (package math), both loaded on demand. */
(function () {
  var T = { teal: "0B7E71", mint: "9ED8D2", pale: "F2F6F5", ink: "111111", gray: "5F6B76", muted: "7A8590", line: "D9E0E4", white: "FFFFFF", black: "111111" };
  var FONT = "Poppins";
  var W = 13.333, X0 = 0.6, CW = W - 2 * X0;
  var nf = function (x) { return Math.round(x).toLocaleString("en-US"); };
  var money = function (x) { return "$" + nf(x); };
  var money2 = function (x) { return "$" + x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  function approx(x) { if (x == null || !isFinite(x)) return null; var st = x >= 100000 ? 1000 : x >= 10000 ? 100 : x >= 1000 ? 10 : 1; return "~" + nf(Math.round(x / st) * st); }
  function short(x) { return x >= 1e6 ? (x / 1e6).toFixed(x >= 1e7 ? 0 : 1) + "M" : nf(x); }
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/presentation\.js.*$/, "") : "../shared/"; })();

  // Analyzer -> Nielsen Scarborough category slides (shared/slides/<id>-market.png, -media.png)
  var SCAR = { auto: "auto", "higher-ed": "education", financial: "finance", furniture: "furniture", "furniture-analyzer": "furniture",
               healthcare: "healthcare", "home-services": "home-improvement", legal: "legal", travel: "travel" };
  // Plan channels -> platform guides (shared/slides/<id>-demo.png)
  var GUIDE = { ctv: ["ctv", "Connected TV"], youtube: ["streaming-tv", "Streaming TV"], social: ["social", "Social"], tiktok: ["social", "Social"],
                snapchat: ["social", "Social"], audio: ["streaming-audio", "Streaming audio"], search: ["search", "Search"], shopping: ["ecommerce", "Ecommerce"] };
  // AudienceSCAN's ad types in short form (as the analyzer's Ad response panel shows them)
  var SHORT = { "Ad on a social network": "Social", "Streaming TV advertising (such as Hulu, Pluto TV or YouTube TV)": "Streaming TV",
    "Ad on search results pages (like on Google, Yahoo or Bing)": "Search", "Mobile phone app or text message": "Mobile",
    "Television (traditional, including cable or satellite subscription)": "TV/Cable/Sat.", "Ad that plays before or during the video you want to watch": "Pre-roll",
    "Online display ads (banners and pop-up ads)": "Online display", "Emailed ad or newsletter": "Email", "Text link ad on a website": "Text link",
    "Ads/Coupons in your mailbox": "Direct mail", "Advertising circulars in your mailbox or inserted in the newspaper": "Circulars",
    "Radio (over-the-air, online, mobile or tablet)": "Radio", "Outdoor ad/sign/billboard/transit": "Outdoor", "Newspaper (print, online, mobile or tablet)": "Newspaper",
    "Ads at movie theater": "Movie theater", "Ad on a podcast": "Podcast", "Magazine (print, online, mobile or on tablet)": "Magazine" };
  var shortAd = function (t) { return SHORT[t] || String(t).replace(/ \(.*\)$/, ""); };
  var DIGITAL = { "Social": 1, "Streaming TV": 1, "Search": 1, "Mobile": 1, "Pre-roll": 1, "Online display": 1, "Email": 1, "Text link": 1, "Podcast": 1 };

  function dataUrl(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
      .then(function (b) { return new Promise(function (ok) { var f = new FileReader(); f.onload = function () { ok(f.result); }; f.onerror = function () { ok(null); }; f.readAsDataURL(b); }); })
      .catch(function () { return null; });
  }
  function T_(s, text, o) { o.fontFace = o.fontFace || FONT; o.margin = o.margin == null ? 0 : o.margin; o.isTextBox = true; s.addText(text, o); }

  function frame(pres, s, ctx, eyebrow, title, n) {
    s.background = { color: T.white };
    if (ctx.logoPng) s.addImage({ data: ctx.logoPng, x: 12.25, y: 0.3, w: 0.66, h: 0.66 });
    T_(s, eyebrow.toUpperCase(), { x: X0, y: 0.42, w: 10.5, h: 0.3, fontSize: 11, bold: true, color: T.teal, charSpacing: 1.5 });
    T_(s, title, { x: X0, y: 0.74, w: 11.3, h: 0.95, fontSize: title.length > 70 ? 24 : 28, bold: true, color: T.ink, valign: "top" });
    T_(s, ctx.client + (ctx.placeShort ? "  |  " + ctx.placeShort : "") + "  |  Prepared by Adtaxi", { x: X0, y: 7.02, w: 9, h: 0.28, fontSize: 9, color: T.muted });
    T_(s, String(n), { x: 12.2, y: 7.02, w: 0.55, h: 0.28, fontSize: 9, color: T.muted, align: "right" });
  }
  function card(pres, s, x, y, w, h, fill) { s.addShape(pres.shapes.RECTANGLE, { x: x, y: y, w: w, h: h, fill: { color: fill || T.pale }, line: { color: fill || T.pale } }); }
  function stat(pres, s, x, y, w, h, big, label, note) {
    card(pres, s, x, y, w, h);
    T_(s, big, { x: x + 0.22, y: y + 0.14, w: w - 0.4, h: 0.6, fontSize: big.length > 9 ? 22 : 28, bold: true, color: T.teal, fit: "shrink" });
    var two = label.length > 26;   // a long label takes two lines and pushes the note down
    T_(s, label, { x: x + 0.22, y: y + 0.74, w: w - 0.4, h: two ? 0.5 : 0.3, fontSize: 11, bold: true, color: T.ink, valign: "top" });
    if (note) T_(s, note, { x: x + 0.22, y: y + (two ? 1.26 : 1.04), w: w - 0.4, h: h - (two ? 1.32 : 1.12), fontSize: 9.5, color: T.gray, valign: "top" });
  }
  function takeaway(pres, s, x, y, w, h, text) {
    card(pres, s, x, y, w, h, T.teal);
    T_(s, [{ text: "WHAT THIS MEANS  ", options: { bold: true, color: T.mint, fontSize: 10 } }, { text: text, options: { color: T.white, fontSize: 12.5 } }],
      { x: x + 0.25, y: y + 0.05, w: w - 0.5, h: h - 0.1, valign: "middle" });
  }
  function source(s, text, y) { T_(s, text, { x: X0, y: y || 6.62, w: CW, h: 0.34, fontSize: 8.5, color: T.muted, valign: "top" }); }
  function lower(x) { return x ? x.charAt(0).toLowerCase() + x.slice(1) : x; }

  // ---------- Slides ----------
  function cover(pres, ctx) {
    var s = pres.addSlide(); s.background = { color: T.black };
    [[4.4, "1C1C1C"], [3.5, "232323"], [2.6, "2B2B2B"], [1.7, "333333"]].forEach(function (r) {
      s.addShape(pres.shapes.OVAL, { x: 11.2 - r[0] / 2, y: 1.9 - r[0] / 2, w: r[0], h: r[0], fill: { color: r[1] }, line: { color: r[1] } }); });
    if (ctx.logoPng) s.addImage({ data: ctx.logoPng, x: 10.45, y: 1.15, w: 1.5, h: 1.5 });
    T_(s, "ADTAXI MARKETING PROPOSAL", { x: 0.8, y: 2.1, w: 8, h: 0.35, fontSize: 12, bold: true, color: T.mint, charSpacing: 2 });
    var named = ctx.client && ctx.client !== "Prepared for you";
    // the client's name on its own line
    T_(s, named ? [{ text: "A growth plan for", options: { breakLine: true } }, { text: ctx.client }] : "Your growth plan", { x: 0.8, y: 2.5, w: 8.6, h: 1.6, fontSize: (ctx.client || "").length > 24 ? 34 : 40, bold: true, color: T.white, valign: "top", fit: "shrink" });
    T_(s, (ctx.lineLabel && !/^(any|all)\b/i.test(ctx.lineLabel) ? ctx.lineLabel + " in " : (ctx.catName ? ctx.catName + " in " : "In ")) + (ctx.areaName || "your trade area") + ": who your customers are, where they live, when they buy, and the plan to reach them.",
      { x: 0.8, y: 4.15, w: 7.8, h: 0.85, fontSize: 15, color: "D6DCDF", valign: "top" });
    var pills = [ctx.dateLabel].concat(ctx.rep ? ["Prepared by " + ctx.rep + ", Adtaxi"] : []), x = 0.8;
    pills.forEach(function (t) {
      var w = Math.max(1.9, t.length * 0.105 + 0.5);
      T_(s, t, { x: x, y: 5.3, w: w, h: 0.42, fontSize: 11, color: T.white, align: "center", valign: "middle", shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.06, line: { color: "6B7378", width: 0.75 } });
      x += w + 0.15;
    });
    card(pres, s, 0, 6.55, W, 0.95, T.teal);
    T_(s, "CONFIDENTIAL  ·  Built in the Adtaxi Market Analyzer from Census, Nielsen Scarborough, AudienceSCAN and Adtaxi data", { x: 0.8, y: 6.55, w: 11.5, h: 0.95, fontSize: 11, color: T.white, valign: "middle" });
  }

  function glance(pres, ctx, n) {
    var s = pres.addSlide(), P = ctx.pkg;
    frame(pres, s, ctx, "At a glance", ctx.headline, n);
    var cards = [[nf(ctx.stats.aud), ctx.audienceNoun, "In the trade area: " + nf(ctx.stats.zips) + " ZIPs, " + short(ctx.stats.pop) + " people"],
                 [ctx.stats.idx ? nf(ctx.stats.idx) : "—", "index vs. U.S.", ctx.stats.idx ? (ctx.stats.idx >= 100 ? Math.round(ctx.stats.idx - 100) + "% more concentrated than the U.S. average" : "Below the U.S. average; spend targets the best ZIPs") : ""],
                 [money(ctx.total), "a month", ctx.strategy.label + " plan across " + ctx.plan.length + " platform" + (ctx.plan.length > 1 ? "s" : "")],
                 P.R ? [Math.round(P.R.share * 100) + "%", "est. monthly reach", "About " + (Math.round(P.R.freq * 10) / 10) + " times each, " + approx(P.R.reach).replace("~", "about ") + " people"]
                     : P.T.leads ? [approx(P.T.leads), "est. leads a month", "From Search and Meta"] : [approx(P.T.impr) || "—", "targeted impressions", "A month"]];
    var w = (CW - 3 * 0.3) / 4;
    cards.forEach(function (c, i) { stat(pres, s, X0 + i * (w + 0.3), 2.0, w, 1.85, c[0], c[1], c[2]); });
    T_(s, "Inside", { x: X0, y: 4.25, w: 4, h: 0.35, fontSize: 14, bold: true, color: T.ink });
    var items = ctx.toc.map(function (t, i) { return { text: t, options: { bullet: { type: "number" }, breakLine: i < ctx.toc.length - 1 } }; });
    var half = Math.ceil(items.length / 2);
    [items.slice(0, half), items.slice(half)].forEach(function (list, k) {
      if (!list.length) return;
      if (k === 1) list = list.map(function (it) { return { text: it.text, options: Object.assign({}, it.options, { bullet: { type: "number", startAt: half + 1 } }) }; });
      list[list.length - 1].options.breakLine = false;
      T_(s, list, { x: X0 + k * 6.1, y: 4.65, w: 5.8, h: 2.1, fontSize: 13, color: T.ink, valign: "top", paraSpaceAfter: 6 });
    });
  }

  function imageSlide(pres, ctx, n, eyebrow, title, img, note) {
    var s = pres.addSlide();
    frame(pres, s, ctx, eyebrow, title, n);
    var h = 4.85, w = h * 1467 / 825, x = (W - w) / 2;
    s.addShape(pres.shapes.RECTANGLE, { x: x - 0.02, y: 1.83, w: w + 0.04, h: h + 0.04, fill: { color: T.line }, line: { color: T.line } });
    s.addImage({ data: img, x: x, y: 1.85, w: w, h: h });
    if (note) source(s, note, 6.72);
  }

  function adResponse(pres, ctx, n) {
    var rows = ctx.adRows; if (!rows || !rows.length) return false;
    // What Adtaxi sells: digital media, plus newspaper in the Digital & Print view
    var list = rows.map(function (r) { return [shortAd(r[0]), r[1], r[2]]; }).filter(function (r) { return DIGITAL[r[0]] || (ctx.printView && r[0] === "Newspaper"); }).slice(0, 8);
    if (!list.length) return false;
    var top = list[0], lift = top[2] ? Math.round((top[1] / top[2] - 1) * 100) : null;
    var s = pres.addSlide();
    frame(pres, s, ctx, "How to reach them", top[0] + " ads move " + ctx.adNoun + " most" + (lift != null && lift > 0 ? ", " + lift + "% more than the average adult" : ""), n);
    var labels = list.map(function (r) { return r[0]; }).reverse();
    s.addChart(pres.charts.BAR, [{ name: ctx.adNounCap || "This audience", labels: labels, values: list.map(function (r) { return r[1]; }).reverse() },
                                 { name: "All adults", labels: labels, values: list.map(function (r) { return r[2] || 0; }).reverse() }], {
      x: X0, y: 1.85, w: 7.6, h: 4.7, barDir: "bar", barGrouping: "clustered", barGapWidthPct: 55, chartColors: [T.teal, "C2C6CC"],
      showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.0\"%\"", dataLabelFontSize: 9, dataLabelColor: "333333", dataLabelFontFace: "+mn-lt",
      catAxisLabelColor: T.ink, catAxisLabelFontSize: 11, catAxisLabelFontFace: "+mn-lt", valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" },
      showLegend: true, legendPos: "b", legendFontSize: 10, legendFontFace: "+mn-lt", legendColor: T.gray });
    var x = X0 + 8.0, w = CW - 8.0;
    stat(pres, s, x, 1.95, w, 1.6, top[1].toFixed(1).replace(/\.0$/, "") + "%", "acted on a " + top[0].toLowerCase() + " ad", "in the past 30 days, vs. " + (top[2] ? top[2].toFixed(1).replace(/\.0$/, "") + "% of all adults" : "all adults"));
    var second = list[1];
    if (second) stat(pres, s, x, 3.75, w, 1.35, "#2  " + second[0], "", second[1].toFixed(1).replace(/\.0$/, "") + "% acted on one in the past 30 days");
    takeaway(pres, s, x, 5.3, w, 1.25, "Lead with the media this audience already responds to; the plan below builds on the top of this list.");
    source(s, "Source: 2026 AudienceSCAN® (AdMall): share who took action after seeing or hearing an ad in each medium in the past 30 days, " + ctx.adNoun + " vs. all U.S. adults." + (ctx.printView ? "" : " Digital media shown."), 6.66);
    return true;
  }

  function timing(pres, ctx, n) {
    var t = ctx.timing; if (!t || !t.index) return false;
    var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], MONL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    var hi = 0, lo = 0; t.index.forEach(function (v, i) { if (v > t.index[hi]) hi = i; if (v < t.index[lo]) lo = i; });
    var peakSet = t.index.map(function (v) { return v >= 105; });
    var s = pres.addSlide();
    frame(pres, s, ctx, "When customers buy", (t.kind === "web" ? "Online interest" : "Category sales") + " peak in " + MONL[hi] + " and are lowest in " + MONL[lo], n);
    card(pres, s, X0, 1.85, 8.0, 4.75);
    T_(s, t.label, { x: X0 + 0.25, y: 2.0, w: 7.5, h: 0.32, fontSize: 13, bold: true, color: T.ink });
    T_(s, (t.kind === "web" ? "Visits to the category's websites" : "Sales") + " by month, average month = 100", { x: X0 + 0.25, y: 2.32, w: 7.5, h: 0.28, fontSize: 10, color: T.gray });
    s.addChart(pres.charts.BAR, [{ name: "Index", labels: MON, values: t.index }], {
      x: X0 + 0.1, y: 2.65, w: 7.8, h: 3.75, barDir: "col", barGapWidthPct: 45, chartColors: t.index.map(function (v, i) { return peakSet[i] ? T.teal : T.mint; }),
      showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0", dataLabelFontSize: 9, dataLabelColor: "333333", dataLabelFontFace: "+mn-lt",
      catAxisLabelColor: T.gray, catAxisLabelFontSize: 10, catAxisLabelFontFace: "+mn-lt", valAxisHidden: true, valAxisMinVal: 0,
      valAxisMaxVal: Math.ceil(Math.max.apply(null, t.index) / 10) * 10 + 10, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false });
    var x = X0 + 8.35, w = CW - 8.35, peaks = MON.filter(function (m, i) { return peakSet[i]; });
    stat(pres, s, x, 1.95, w, 1.55, MON[hi] + " " + Math.round(t.index[hi]), "the peak month", Math.round(t.index[hi] - 100) + "% above an average month");
    stat(pres, s, x, 3.7, w, 1.4, peaks.length ? peaks[0] + "–" + peaks[peaks.length - 1] : MON[hi], "the busy stretch", peaks.length ? peaks.length + " months at 5% or more above average" : "");
    takeaway(pres, s, x, 5.3, w, 1.3, "Start campaigns 4–6 weeks before " + MONL[peakSet.indexOf(true) >= 0 ? peakSet.indexOf(true) : hi] + " so ads are building familiarity as demand rises.");
    source(s, "Source: " + t.source + (t.note ? " " + t.note : ""), 6.7);
    return true;
  }

  function tradeArea(pres, ctx, n) {
    var s = pres.addSlide(), st = ctx.stats;
    frame(pres, s, ctx, "Your trade area", ctx.areaHeadline, n);
    if (ctx.mapPng) {
      s.addShape(pres.shapes.RECTANGLE, { x: X0, y: 1.85, w: 5.4, h: 4.05, fill: { color: "F4F7FA" }, line: { color: T.line, width: 0.75 } });
      s.addImage({ data: ctx.mapPng, x: X0 + 0.05, y: 1.9, w: 5.3, h: 3.95 });
      T_(s, "Darker ZIPs: more " + ctx.audienceNoun + " (index vs. U.S.)", { x: X0, y: 5.98, w: 5.4, h: 0.28, fontSize: 9, color: T.gray });
    }
    var x0 = ctx.mapPng ? X0 + 5.75 : X0, cw = (CW - (ctx.mapPng ? 5.75 : 0) - 0.3) / 2;
    [[nf(st.aud), ctx.audienceNoun, ctx.profileLine || ""], [st.idx ? nf(st.idx) : "—", "index vs. U.S.", st.idx ? "100 is the U.S. average" : ""],
     [nf(st.zips), "ZIPs", short(st.pop) + " people in the trade area"], [ctx.planZips ? nf(ctx.planZips) : nf(st.zips), "ZIPs in the plan", ctx.concLine || ""]]
      .forEach(function (c, i) { stat(pres, s, x0 + (i % 2) * (cw + 0.3), 1.9 + Math.floor(i / 2) * 1.75, cw, 1.55, c[0], c[1], c[2]); });
    var top = ctx.topZips || [];
    if (top.length) {
      var hdr = { bold: true, color: T.white, fill: { color: T.black }, fontSize: 10, fontFace: FONT };
      var body = [[{ text: ctx.topTitle || "Top ZIPs", options: hdr }, { text: "Prospects", options: Object.assign({ align: "right" }, hdr) }, { text: "Index", options: Object.assign({ align: "right" }, hdr) }]];
      top.slice(0, 4).forEach(function (z, i) { var f = { fill: { color: i % 2 ? T.pale : T.white }, fontSize: 10, fontFace: FONT, color: T.ink };
        body.push([{ text: z.zip + " " + z.town, options: f }, { text: nf(z.aud), options: Object.assign({ align: "right" }, f) }, { text: nf(z.idx), options: Object.assign({ align: "right", bold: true }, f) }]); });
      s.addTable(body, { x: x0, y: 5.45, w: 2 * cw + 0.3, colW: [2 * cw + 0.3 - 2.2, 1.2, 1.0], rowH: 0.24, border: { type: "solid", pt: 0.5, color: T.line }, valign: "middle", margin: [0, 0.1, 0, 0.1] });
    }
    if (ctx.competitors && ctx.competitors.length) T_(s, "Local competitors: " + ctx.competitors.join(", "), { x: X0, y: 6.3, w: 5.4, h: 0.32, fontSize: 9.5, color: T.ink });
    source(s, "Audience: Census American Community Survey 2020–2024 and Adtaxi estimates. " + (ctx.place || ""), 6.7);
  }

  function plan(pres, ctx, n) {
    var s = pres.addSlide(), P = ctx.pkg;
    frame(pres, s, ctx, "Recommended plan", money(ctx.total) + " a month, built for " + lower(ctx.strategy.label), n);
    s.addChart(pres.charts.DOUGHNUT, [{ name: "Spend", labels: ctx.plan.map(function (p) { return p.label; }), values: ctx.plan.map(function (p) { return p.amount; }) }], {
      x: X0 - 0.05, y: 1.85, w: 3.9, h: 3.9, holeSize: 66, chartColors: ctx.plan.map(function (p) { return p.color; }), showLegend: false,
      showPercent: ctx.plan.length > 1, showValue: false, dataLabelColor: T.white, dataLabelFontSize: 11, dataLabelFontBold: true, dataLabelFontFace: "+mn-lt" });
    T_(s, [{ text: money(ctx.total), options: { fontSize: 22, bold: true, color: T.ink, breakLine: true } }, { text: "a month", options: { fontSize: 11, color: T.gray } }],
      { x: X0 + 0.9, y: 3.35, w: 2.0, h: 0.9, align: "center", valign: "middle" });
    T_(s, "Monthly spend by platform", { x: X0, y: 5.85, w: 3.8, h: 0.3, fontSize: 10, color: T.gray, align: "center" });
    var hdr = { bold: true, color: T.white, fill: { color: T.black }, fontSize: 11, fontFace: FONT };
    var body = [[{ text: "Platform", options: hdr }, { text: "Role", options: hdr }, { text: "Monthly", options: Object.assign({ align: "right" }, hdr) },
                 { text: "Share", options: Object.assign({ align: "right" }, hdr) }, { text: "Targeted impressions", options: Object.assign({ align: "right" }, hdr) }]];
    ctx.plan.forEach(function (p, i) {
      var f = { fill: { color: i % 2 ? T.pale : T.white }, fontSize: 11, color: T.ink, fontFace: FONT };
      body.push([{ text: [{ text: "■  ", options: { color: p.color } }, { text: p.label }], options: f }, { text: p.role, options: Object.assign({}, f, { color: T.gray }) },
                 { text: money(p.amount), options: Object.assign({ align: "right", bold: true }, f) }, { text: p.pct + "%", options: Object.assign({ align: "right" }, f) },
                 { text: p.est && p.est.impr != null ? approx(p.est.impr) : "On request", options: Object.assign({ align: "right" }, f) }]);
    });
    body.push([{ text: "Total", options: { bold: true, fontSize: 11, fontFace: FONT } }, { text: "" }, { text: money(ctx.total), options: { bold: true, align: "right", fontSize: 11, fontFace: FONT } },
               { text: "100%", options: { bold: true, align: "right", fontSize: 11, fontFace: FONT } }, { text: P.T.impr ? approx(P.T.impr) : "", options: { bold: true, align: "right", fontSize: 11, fontFace: FONT } }]);
    var rowH = ctx.plan.length > 5 ? 0.34 : 0.4;
    s.addTable(body, { x: 4.6, y: 1.9, w: 8.13, colW: [2.65, 1.55, 1.25, 0.85, 1.83], rowH: rowH, border: { type: "solid", pt: 0.5, color: T.line }, valign: "middle", margin: [0, 0.1, 0, 0.1] });
    var ty = Math.max(4.55, 1.9 + rowH * (ctx.plan.length + 2) + 0.3);
    T_(s, "Estimated monthly results", { x: 4.6, y: ty, w: 8, h: 0.32, fontSize: 13, bold: true, color: T.ink });
    var tiles = [];
    if (P.R) tiles.push([Math.round(P.R.share * 100) + "%", "reach, about " + (Math.round(P.R.freq * 10) / 10) + "x each"]);
    if (P.T.clicks) tiles.push([approx(P.T.clicks), "clicks"]);
    if (P.T.leads) tiles.push([approx(P.T.leads), "leads (Search and Meta)"]);
    if (P.T.cpl != null) tiles.push([money(P.T.cpl), "cost per lead"]);
    if (!tiles.length && P.T.impr) tiles.push([approx(P.T.impr), "targeted impressions"]);
    tiles = tiles.slice(0, 4);
    var tw = (8.13 - 0.2 * (tiles.length - 1)) / Math.max(1, tiles.length);
    tiles.forEach(function (t, i) { var x = 4.6 + i * (tw + 0.2); card(pres, s, x, ty + 0.4, tw, 0.95);
      T_(s, t[0], { x: x + 0.18, y: ty + 0.46, w: tw - 0.3, h: 0.5, fontSize: 22, bold: true, color: T.teal });
      T_(s, t[1], { x: x + 0.18, y: ty + 0.95, w: tw - 0.3, h: 0.3, fontSize: 10, color: T.ink }); });
    source(s, "Investment includes Adtaxi management. Estimates are planning figures, not guarantees; see Sources and methods." + (ctx.termNote ? " " + ctx.termNote : ""), 6.7);
  }

  function why(pres, ctx, n) {
    var s = pres.addSlide();
    frame(pres, s, ctx, "Why each platform", "Every platform has a job: " + ctx.plan.map(function (p) { return lower(p.role); }).filter(function (r, i, a) { return a.indexOf(r) === i; }).join(", "), n);
    var hdr = { bold: true, color: T.white, fill: { color: T.black }, fontSize: 11, fontFace: FONT };
    var body = [[{ text: "Platform", options: hdr }, { text: "Why it's in the plan", options: hdr }, { text: "Est. results", options: Object.assign({ align: "right" }, hdr) }]];
    var font = ctx.plan.length > 4 ? 9.5 : 11;
    ctx.plan.forEach(function (p, i) {
      var f = { fill: { color: i % 2 ? T.pale : T.white }, fontSize: font, color: T.ink, fontFace: FONT, valign: "middle" }, e = p.est || {}, r = [];
      if (e.impr != null) r.push(approx(e.impr) + " impressions"); if (e.clicks != null) r.push(approx(e.clicks) + " clicks"); if (e.leads != null) r.push(approx(e.leads) + " leads"); if (e.views != null) r.push(approx(e.views) + " completed views");
      body.push([{ text: [{ text: p.label, options: { bold: true, breakLine: true } }, { text: p.role + " · " + money(p.amount), options: { color: T.gray, fontSize: font - 1.5 } }], options: f },
                 { text: p.reasons.join(" "), options: f }, { text: r.join("\n") || "—", options: Object.assign({ align: "right" }, f) }]);
    });
    s.addTable(body, { x: X0, y: 1.9, w: CW, colW: [2.9, 7.03, 2.2], border: { type: "solid", pt: 0.5, color: T.line }, margin: [0.06, 0.12, 0.06, 0.12], autoPage: false });
    // PowerPoint sizes rows to their text: estimate the table's height so the goal sits just under it
    var est = 0.4 + ctx.plan.reduce(function (h, p) { return h + Math.max(0.62, Math.ceil(p.reasons.join(" ").length / (font > 10 ? 95 : 110)) * font / 72 * 1.25 + 0.14); }, 0);
    var gy = Math.min(6.05, 1.9 + est + 0.3);
    if (ctx.goal) { card(pres, s, X0, gy, CW, 0.55, T.teal);
      T_(s, [{ text: "GOAL  ", options: { bold: true, color: T.mint, fontSize: 10 } }, { text: ctx.goal, options: { color: T.white, fontSize: 12.5 } }], { x: X0 + 0.25, y: gy, w: CW - 0.5, h: 0.55, valign: "middle" }); }
  }

  function bench(pres, ctx, n) {
    var b = ctx.bench; if (!b || !(b.search || b.socialLeads)) return false;
    var s = pres.addSlide();
    frame(pres, s, ctx, "What results look like", "What leads and clicks cost" + (b.label ? ": " + b.label : " in this category"), n);
    var cards = [];
    if (b.search) { if (b.search.cpl) cards.push([money2(b.search.cpl), "cost per lead, Google Search", b.search.cvr ? b.search.cvr + "% of search clicks become leads" : ""]);
                    if (b.search.cpc) cards.push([money2(b.search.cpc), "cost per click, Google Search", b.search.ctr ? b.search.ctr + "% of people who see a search ad click it" : ""]); }
    if (b.socialLeads) { if (b.socialLeads.cpl) cards.push([money2(b.socialLeads.cpl), "cost per lead, Facebook and Instagram", b.socialLeads.cvr ? b.socialLeads.cvr + "% of social clicks become leads" : ""]);
                         if (b.socialLeads.cpc) cards.push([money2(b.socialLeads.cpc), "cost per click, social lead ads", b.socialLeads.ctr ? b.socialLeads.ctr + "% click-through rate" : ""]); }
    cards = cards.slice(0, 4);
    var w = (CW - 0.3 * (cards.length - 1)) / cards.length;
    cards.forEach(function (c, i) { stat(pres, s, X0 + i * (w + 0.3), 2.0, w, 2.1, c[0], c[1], c[2]); });
    takeaway(pres, s, X0, 4.5, CW, 1.1, "These are U.S. medians for the category. Adtaxi's targeting by ZIP and audience aims to beat them; the plan's estimates use them as a conservative starting point.");
    source(s, "Source: " + (ctx.benchSource || "WordStream by LocaliQ 2026 benchmarks, U.S. medians") + ".", 6.6);
    return true;
  }

  function proof(pres, ctx, n) {
    var list = ctx.cases || []; if (!list.length) return false;
    var s = pres.addSlide();
    frame(pres, s, ctx, "Proof", "What this approach has done for businesses like yours", n);
    var w = (CW - 0.3 * (list.length - 1)) / list.length;
    list.forEach(function (c, i) {
      var x = X0 + i * (w + 0.3);
      card(pres, s, x, 2.0, w, 3.9, T.white); s.addShape(pres.shapes.RECTANGLE, { x: x, y: 2.0, w: w, h: 3.9, fill: { type: "none" }, line: { color: T.line, width: 0.75 } });
      s.addShape(pres.shapes.RECTANGLE, { x: x, y: 2.0, w: w, h: 0.07, fill: { color: T.teal }, line: { color: T.teal } });
      T_(s, "CASE STUDY", { x: x + 0.3, y: 2.25, w: w - 0.6, h: 0.28, fontSize: 10, bold: true, color: T.teal, charSpacing: 1.5 });
      T_(s, c.headline, { x: x + 0.3, y: 2.6, w: w - 0.6, h: 1.9, fontSize: list.length > 2 ? 17 : 21, bold: true, color: T.ink, valign: "top", fit: "shrink" });
      T_(s, c.client, { x: x + 0.3, y: 4.6, w: w - 0.6, h: 0.35, fontSize: 12, color: T.ink });
      T_(s, "Platforms: " + c.channels, { x: x + 0.3, y: 5.0, w: w - 0.6, h: 0.7, fontSize: 10, color: T.gray, valign: "top" });
    });
    source(s, "Adtaxi case studies. Full write-ups are available from your Adtaxi contact.", 6.6);
    return true;
  }

  function next(pres, ctx, n) {
    var s = pres.addSlide();
    frame(pres, s, ctx, "Next steps", "From approval to live in about two weeks", n);
    var steps = [["1", "Confirm the plan", "Agree on budget, platforms and trade area. Adjust any line before launch."],
                 ["2", "Set up tracking", "Connect calls, forms and site visits so every platform's results are measured."],
                 ["3", "Launch and build", "Creative goes live" + (ctx.timing && ctx.timing.index ? " ahead of the busy season" : "") + "; spend shifts toward what performs."],
                 ["4", "Review monthly", "A results report each month, and a plan review each quarter."]];
    var w = (CW - 0.3 * 3) / 4;
    steps.forEach(function (st, i) {
      var x = X0 + i * (w + 0.3);
      card(pres, s, x, 2.0, w, 2.9);
      s.addShape(pres.shapes.OVAL, { x: x + 0.25, y: 2.25, w: 0.6, h: 0.6, fill: { color: T.teal }, line: { color: T.teal } });
      T_(s, st[0], { x: x + 0.25, y: 2.25, w: 0.6, h: 0.6, fontSize: 18, bold: true, color: T.white, align: "center", valign: "middle" });
      T_(s, st[1], { x: x + 0.25, y: 3.05, w: w - 0.5, h: 0.4, fontSize: 15, bold: true, color: T.ink });
      T_(s, st[2], { x: x + 0.25, y: 3.5, w: w - 0.5, h: 1.3, fontSize: 11, color: T.gray, valign: "top" });
    });
    card(pres, s, X0, 5.2, CW, 1.25, T.black);
    T_(s, [{ text: "Business outcomes, not just marketing metrics.", options: { bold: true, color: T.white, fontSize: 18, breakLine: true } },
           { text: ctx.termNote || "Investment includes Adtaxi management.", options: { color: "D6DCDF", fontSize: 11 } }], { x: X0 + 0.35, y: 5.2, w: CW - 2, h: 1.25, valign: "middle" });
    if (ctx.logoPng) s.addImage({ data: ctx.logoPng, x: W - X0 - 1.1, y: 5.3, w: 1.05, h: 1.05 });
  }

  function sources(pres, ctx, n) {
    var s = pres.addSlide();
    frame(pres, s, ctx, "Sources and methods", "Where these numbers come from", n);
    T_(s, ctx.footnote, { x: X0, y: 1.9, w: CW, h: 4.9, fontSize: 10, color: T.gray, valign: "top", paraSpaceAfter: 6 });
  }

  function build(ctx, opt) {
    var imgs = {};
    var want = [];
    var sc = SCAR[ctx.cat];
    if (sc) { want.push(["market", BASE + "slides/" + sc + "-market.png"]); want.push(["media", BASE + "slides/" + sc + "-media.png"]); }
    var guides = [];
    ctx.plan.forEach(function (p) { var g = GUIDE[p.id]; if (g && !guides.some(function (x) { return x[0] === g[0]; })) guides.push(g); });
    guides.slice(0, 3).forEach(function (g) { want.push(["g:" + g[0], BASE + "slides/" + g[0] + "-demo.png"]); });
    return Promise.all(want.map(function (w) { return dataUrl(w[1]).then(function (d) { imgs[w[0]] = d; }); })).then(function () {
      var pres = new window.PptxGenJS();
      pres.layout = "LAYOUT_WIDE";
      pres.author = "Adtaxi"; pres.company = "Adtaxi"; pres.title = "Presentation: " + ctx.client;
      pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
      var AP = window.AdtaxiProposal, Tt = AP.totals(ctx.plan);
      ctx.pkg = { T: Tt, R: AP.reachFreq(Tt.impr, ctx.stats.planAud || ctx.stats.aud) };
      // Table of contents follows the slides that will be built
      var toc = [];
      if (imgs.market || imgs.media) toc.push("The " + (ctx.catName || "category") + " market");
      if (ctx.adRows && ctx.adRows.length) toc.push("How to reach your customers");
      if (ctx.timing && ctx.timing.index) toc.push("When customers buy");
      toc.push("Your trade area", "Recommended plan and why");
      if (guides.length) toc.push("Platform guides");
      if (ctx.bench && (ctx.bench.search || ctx.bench.socialLeads)) toc.push("What results look like");
      if (ctx.cases && ctx.cases.length) toc.push("Proof");
      toc.push("Next steps");
      ctx.toc = toc;
      var n = 2;
      cover(pres, ctx);
      glance(pres, ctx, n++);
      if (imgs.market) imageSlide(pres, ctx, n++, "The category", "Who buys " + (ctx.catNoun || "in this category") + " nationally", imgs.market, "Source: Nielsen Scarborough USA+ Spring 2026. National figures.");
      if (imgs.media) imageSlide(pres, ctx, n++, "The category", "How " + (ctx.catNoun || "category") + " buyers use media", imgs.media, "Source: Nielsen Scarborough USA+ Spring 2026. National figures.");
      if (adResponse(pres, ctx, n)) n++;
      if (timing(pres, ctx, n)) n++;
      tradeArea(pres, ctx, n++);
      plan(pres, ctx, n++);
      why(pres, ctx, n++);
      guides.slice(0, 3).forEach(function (g) { if (imgs["g:" + g[0]]) imageSlide(pres, ctx, n++, "Platform guide", g[1] + ": who it reaches", imgs["g:" + g[0]], "Source: Nielsen Scarborough USA+ Spring 2026. National figures."); });
      if (bench(pres, ctx, n)) n++;
      if (proof(pres, ctx, n)) n++;
      next(pres, ctx, n++);
      sources(pres, ctx, n++);
      if (opt && opt.output) return pres.write({ outputType: opt.output });   // for testing
      if (!window.JSZip) return pres.writeFile({ fileName: ctx.fileName });
      // Rewrite the archive without folder entries, which SharePoint and other cloud editors can fail to open
      return pres.write({ outputType: "arraybuffer" }).then(function (buf) { return window.JSZip.loadAsync(buf); }).then(function (z) {
        var out = new window.JSZip();
        var files = Object.keys(z.files).filter(function (k) { return !z.files[k].dir; });
        return Promise.all(files.map(function (k) { return z.files[k].async("uint8array").then(function (d) { out.file(k, d, { createFolders: false }); }); }))
          .then(function () { return out.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation", compression: "DEFLATE" }); });
      }).then(function (blob) {
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = ctx.fileName; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        return ctx.fileName;
      });
    });
  }
  window.AdtaxiPresentation = { build: build };
})();
