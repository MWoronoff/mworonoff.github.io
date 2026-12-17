/* PDF version of the proposal. shared/proposal.js lays out its two slides with a small part of the PptxGenJS API
   (addSlide, addShape, addText, addImage, addTable). AdtaxiPdfPres offers that same part and draws it with jsPDF
   (shared/vendor/jspdf-2.5.2.umd.min.js), so the PDF and the PowerPoint come from one layout. Units are inches on a
   10 x 7.5 in page (PowerPoint's 4:3); Arial is drawn as Helvetica, which has the same widths. */
(function () {
  var PT = 72;   // points per inch
  function rgb(hex) { hex = String(hex || "000000").replace("#", ""); return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)]; }

  function Pres() {
    this.layout = "LAYOUT_4x3"; this.shapes = { RECTANGLE: "rect", ROUNDED_RECTANGLE: "rrect" };
    this.slides = []; this.title = ""; this.author = ""; this.company = "";
  }
  Pres.prototype.addSlide = function () {
    var s = { ops: [], background: null };
    ["addShape", "addText", "addImage", "addTable"].forEach(function (k) { s[k] = function () { s.ops.push([k, [].slice.call(arguments)]); }; });
    this.slides.push(s);
    return s;
  };

  // ---- text ----
  // Runs: [{ text, options }] or a plain string. Returns paragraphs, each a list of styled words.
  function paragraphs(text, base) {
    var runs = typeof text === "string" || typeof text === "number" ? [{ text: String(text), options: {} }] : text || [];
    var paras = [{ words: [], bullet: null }];
    runs.forEach(function (r) {
      var o = Object.assign({}, base, r.options || {});
      var parts = String(r.text == null ? "" : r.text).split("\n");
      parts.forEach(function (part, pi) {
        if (pi > 0) paras.push({ words: [], bullet: null });
        var P = paras[paras.length - 1];
        if (o.bullet && P.bullet == null) P.bullet = o.bullet;
        part.split(/(\s+)/).forEach(function (w) { if (w) P.words.push({ t: w, o: o }); });
      });
      if (r.options && r.options.breakLine) paras.push({ words: [], bullet: null });
    });
    if (paras.length > 1 && !paras[paras.length - 1].words.length) paras.pop();
    return paras;
  }
  function setFont(doc, o, scale) {
    doc.setFont("helvetica", o.bold ? "bold" : "normal");
    doc.setFontSize((o.fontSize || 12) * (scale || 1));
    doc.setCharSpace(o.charSpacing ? o.charSpacing * (scale || 1) / PT : 0);   // points to inches
  }
  function wordW(doc, w, scale) { setFont(doc, w.o, scale); return doc.getTextWidth(w.t) + (w.o.charSpacing ? w.o.charSpacing * (scale || 1) / PT * w.t.length : 0); }   // in inches (the document unit)
  // Lays paragraphs into lines no wider than maxW (inches). Each line: { items:[{w,x}], width, height }.
  function layout(doc, paras, maxW, scale, lineSpacing) {
    var lines = [];
    paras.forEach(function (P) {
      var indent = P.bullet ? 0.16 : 0, cur = { items: [], width: indent, height: 0, bullet: P.bullet, first: true }, startNew = function () { lines.push(cur); cur = { items: [], width: indent, height: 0 }; };
      if (!P.words.length) { var fs = 12; cur.height = fs * (scale || 1) * (lineSpacing || 1.2) / PT; lines.push(cur); return; }
      P.words.forEach(function (w) {
        var ws = wordW(doc, w, scale), sp = /^\s+$/.test(w.t);
        if (sp && !cur.items.length) return;
        if (!sp && cur.items.length && cur.width + ws > maxW + 1e-6) {
          while (cur.items.length && /^\s+$/.test(cur.items[cur.items.length - 1].w.t)) { var last = cur.items.pop(); cur.width -= last.ws; }
          startNew();
        }
        cur.items.push({ w: w, ws: ws, x: cur.width }); cur.width += ws;
        cur.height = Math.max(cur.height, (w.o.fontSize || 12) * (scale || 1) * (lineSpacing || 1.2) / PT);
      });
      while (cur.items.length && /^\s+$/.test(cur.items[cur.items.length - 1].w.t)) { var l2 = cur.items.pop(); cur.width -= l2.ws; }
      lines.push(cur);
    });
    return lines;
  }
  function margins(m) {
    if (m == null) return [0.1, 0.05, 0.1, 0.05];   // PowerPoint's default text box inset (l, t, r, b)
    if (typeof m === "number") { var v = m / PT; return [v, v, v, v]; }   // a single number is in points
    return [m[1] != null ? m[1] : 0, m[0] || 0, m[3] != null ? m[3] : m[1] || 0, m[2] != null ? m[2] : m[0] || 0];   // table margins: [t, r, b, l] in inches
  }
  // Draws text in the box; returns the height used. measureOnly skips drawing.
  function drawText(doc, text, o, box, measureOnly) {
    var mg = box.mg || margins(o.margin), x = box.x + mg[0], y = box.y + mg[1], w = Math.max(0.05, box.w - mg[0] - mg[2]), h = box.h != null ? box.h - mg[1] - mg[3] : null;
    var base = { fontSize: o.fontSize || 12, bold: !!o.bold, color: o.color || "000000", charSpacing: o.charSpacing || 0 };
    var paras = paragraphs(text, base), scale = 1, lines = layout(doc, paras, w, scale, 1.2), total = lines.reduce(function (a, l) { return a + l.height; }, 0);
    if ((o.shrinkText || o.fit === "shrink") && h != null) {
      while (total > h + 0.01 && scale > 0.5) { scale -= 0.05; lines = layout(doc, paras, w, scale, 1.2); total = lines.reduce(function (a, l) { return a + l.height; }, 0); }
      // a single line that is too wide also shrinks
      while (lines.length > 1 && !paras.some(function (p) { return p.words.length > 1; }) && scale > 0.5) { scale -= 0.05; lines = layout(doc, paras, w, scale, 1.2); total = lines.reduce(function (a, l) { return a + l.height; }, 0); }
    }
    if (measureOnly) return total + mg[1] + mg[3];
    var vy = y, va = o.valign || "top";
    if (h != null && va === "middle") vy = y + (h - total) / 2;
    else if (h != null && va === "bottom") vy = y + h - total;
    lines.forEach(function (L) {
      var lx = x + (o.align === "center" ? (w - L.width) / 2 : o.align === "right" ? w - L.width : 0);
      var baseline = vy + L.height * 0.84;
      if (L.bullet) { setFont(doc, L.items[0] ? L.items[0].w.o : base, scale); doc.setTextColor.apply(doc, rgb(base.color)); doc.text("\u2022", lx, baseline); }
      L.items.forEach(function (it) {
        if (/^\s+$/.test(it.w.t)) return;
        setFont(doc, it.w.o, scale); doc.setTextColor.apply(doc, rgb(it.w.o.color || base.color));
        doc.text(String(it.w.t).replace(/\u2212/g, "\u2013").replace(/\u25B2/g, "+").replace(/\u25BC/g, "\u2013"), lx + it.x, baseline);
      });
      vy += L.height;
    });
    doc.setCharSpace(0);
    return total + mg[1] + mg[3];
  }

  // ---- shapes, images, tables ----
  function drawShape(doc, type, o) {
    var f = o.fill && o.fill.color, ln = o.line && o.line.color, style = f && ln ? "FD" : f ? "F" : "D";
    if (f) doc.setFillColor.apply(doc, rgb(f));
    if (ln) { doc.setDrawColor.apply(doc, rgb(ln)); doc.setLineWidth((o.line.width || 0.75) / PT); }
    if (!f && !ln) return;
    if (type === "rrect") { var r = Math.min(o.rectRadius || 0.08, o.w / 2, o.h / 2); doc.roundedRect(o.x, o.y, o.w, o.h, r, r, style); }
    else doc.rect(o.x, o.y, o.w, o.h, style);
  }
  function drawImage(doc, o) {
    if (!o.data) return;
    var fmt = /^data:image\/jpe?g/i.test(o.data) ? "JPEG" : "PNG";
    try { doc.addImage(o.data, fmt, o.x, o.y, o.w, o.h, undefined, "FAST"); } catch (e) {}
  }
  function cellOf(c) { return c != null && typeof c === "object" && !Array.isArray(c) && ("text" in c) ? c : { text: c == null ? "" : c, options: {} }; }
  function drawTable(doc, rows, o) {
    var colW = o.colW || rows[0].map(function () { return o.w / rows[0].length; }), mg = margins(o.margin || [0.04, 0.07, 0.04, 0.07]);
    var bw = o.border && o.border.pt != null ? o.border.pt / PT : 0.5 / PT, bc = (o.border && o.border.color) || "D0D7DE";
    var y = o.y;
    rows.forEach(function (row) {
      var cells = row.map(cellOf), hgt = o.rowH || 0;
      cells.forEach(function (c, i) {
        var co = Object.assign({ fontSize: o.fontSize, color: o.color, bold: false }, c.options || {});
        hgt = Math.max(hgt, drawText(doc, c.text, co, { x: 0, y: 0, w: colW[i], h: null, mg: mg }, true));
      });
      var x = o.x;
      cells.forEach(function (c, i) {
        var co = Object.assign({ fontSize: o.fontSize, color: o.color, valign: o.valign || "top" }, c.options || {});
        if (co.fill && co.fill.color) { doc.setFillColor.apply(doc, rgb(co.fill.color)); doc.rect(x, y, colW[i], hgt, "F"); }
        doc.setDrawColor.apply(doc, rgb(bc)); doc.setLineWidth(bw); doc.rect(x, y, colW[i], hgt, "D");
        drawText(doc, c.text, co, { x: x, y: y, w: colW[i], h: hgt, mg: mg });
        x += colW[i];
      });
      y += hgt;
    });
  }

  Pres.prototype.render = function () {
    var J = window.jspdf && window.jspdf.jsPDF;
    if (!J) throw new Error("PDF library not loaded");
    var doc = new J({ unit: "in", format: [10, 7.5], orientation: "landscape", compress: true });
    doc.setProperties({ title: this.title, author: this.author, creator: this.company });
    this.slides.forEach(function (s, si) {
      if (si) doc.addPage([10, 7.5], "landscape");
      if (s.background && s.background.color && s.background.color.toUpperCase() !== "FFFFFF") { doc.setFillColor.apply(doc, rgb(s.background.color)); doc.rect(0, 0, 10, 7.5, "F"); }
      s.ops.forEach(function (op) {
        var k = op[0], a = op[1];
        if (k === "addShape") drawShape(doc, a[0], a[1]);
        else if (k === "addImage") drawImage(doc, a[0]);
        else if (k === "addText") drawText(doc, a[0], a[1] || {}, { x: a[1].x, y: a[1].y, w: a[1].w, h: a[1].h });
        else if (k === "addTable") drawTable(doc, a[0], a[1] || {});
      });
    });
    return doc;
  };
  Pres.prototype.write = function (opt) { var doc = this.render(); return Promise.resolve(opt && opt.outputType === "blob" ? doc.output("blob") : doc.output(opt && opt.outputType === "base64" ? "datauristring" : "arraybuffer")); };
  Pres.prototype.writeFile = function (opt) { var doc = this.render(); doc.save((opt && opt.fileName) || "proposal.pdf"); return Promise.resolve(opt && opt.fileName); };
  window.AdtaxiPdfPres = Pres;
})();
