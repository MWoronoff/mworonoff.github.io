/* Download menu: every download on the site offers PowerPoint, PDF or Google Slides.
   window.AdtaxiDownload
     .menu(opts)       -> a "Download ▾" button with the three choices. opts:
                          name    file name without extension
                          run     function (fmt) -> Promise, fmt "pptx" | "pdf" (Google Slides runs "pptx")
                          label   button text (default "Download")
                          cls     button class (default "dlm-link", a text link; "az-btn", "az-btn primary" etc. also work)
                          status  optional element for progress text
     .fromPdfUrl(url, name)       -> run function for a PDF file already on the site
     .fromCanvases(getCanvases, name, opt) -> run function for pages drawn on the page (opt.pdf: function to build the PDF instead)
     .capture(node, opt)          -> Promise of canvases (html2canvas), sliced into pages when opt.page is set
     .withPrintStyles(fn)         -> runs fn with the page's @media print rules applied on screen, for capturing a print layout
     .formatItems(label, run)     -> three items for an existing Export menu ("<label> (PowerPoint)" ...)
   PowerPoint files made from a PDF or a page show each page as a picture on its own slide: they look the same, but the
   text isn't editable. Google Slides downloads the PowerPoint file and opens Google Drive in a new tab to upload it; the menu tells people to use File > Save as Google Slides there. */
(function () {
  "use strict";
  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.replace(/[^\/]*$/, "") : "../shared/";
  var VENDOR = BASE + "vendor/";
  var LIBS = {
    pptx: VENDOR + "pptxgenjs-4.0.1.bundle.js",
    pdf: VENDOR + "jspdf-2.5.2.umd.min.js",
    pdfjs: VENDOR + "pdfjs-3.11.174/pdf.min.js",
    h2c: VENDOR + "html2canvas-1.4.1.min.js"
  };
  var DRIVE = "https://drive.google.com/drive/my-drive";
  var FORMATS = [
    ["pptx", "PowerPoint", "Opens in PowerPoint"],
    ["pdf", "PDF", "Ready to email or print"],
    ["gslides", "Google Slides", "Upload to Drive, then File \u2192 Save as Google Slides"]
  ];

  var loaded = {};
  function load(src) {
    if (loaded[src]) return loaded[src];
    return (loaded[src] = new Promise(function (ok, fail) {
      var s = document.createElement("script"); s.src = src; s.async = true;
      s.onload = function () { ok(); }; s.onerror = function () { loaded[src] = null; fail(new Error("a download library didn't load")); };
      document.head.appendChild(s);
    }));
  }

  var css = ".dlm{position:relative;display:inline-block}" +
    ".dlm-link{background:none;border:0;padding:0;font:inherit;font-weight:600;color:var(--teal,#0f7a6c);cursor:pointer;white-space:nowrap}" +
    ".dlm-link:hover{text-decoration:underline}" +
    ".dlm-menu{position:absolute;top:calc(100% + 6px);right:0;z-index:1000;background:#fff;border:1px solid #d6e0e3;border-radius:12px;" +
    "box-shadow:0 10px 28px rgba(0,0,0,.16);width:300px;padding:6px;text-align:left}" +
    ".dlm-menu.left{right:auto;left:0}.dlm-menu.up{top:auto;bottom:calc(100% + 6px)}" +
    ".dlm .dlm-menu button{display:block!important;width:100%!important;background:none!important;border:0!important;border-radius:8px!important;padding:9px 11px!important;margin:0!important;" +
    "text-align:left!important;cursor:pointer;font:inherit!important;font-size:14px!important;font-weight:400!important;color:#13263a!important;box-shadow:none!important;text-transform:none!important;letter-spacing:0!important;height:auto!important}" +
    ".dlm .dlm-menu button:hover,.dlm .dlm-menu button:focus-visible{background:#e8f4f2!important;outline:none}" +
    ".dlm-menu b{display:block;font-size:15px;font-weight:600;color:#13263a}.dlm-menu small{display:block;font-size:12.5px;color:#5b6b7a;margin-top:1px;line-height:1.35;font-weight:400}" +
    ".dlm-note{font-size:12.5px;color:#5b6b7a;margin-left:8px}" +
    "@media print{.dlm,.dlm-note{display:none!important}}";
  function addCss() {
    if (document.getElementById("dlm-css")) return;
    var s = document.createElement("style"); s.id = "dlm-css"; s.textContent = css; document.head.appendChild(s);
  }

  // Open Google Drive straight from the click (a later window.open would be blocked as a pop-up)
  function openDrive() { try { return window.open(DRIVE, "_blank", "noopener"); } catch (e) { return null; } }
  var GS_DONE = "Downloaded. In the Google Drive tab: New \u2192 File upload, choose the file, open it, then File \u2192 Save as Google Slides.";

  var openMenus = [];
  document.addEventListener("click", function (e) { openMenus.forEach(function (m) { if (!m.wrap.contains(e.target)) m.close(); }); });

  function menu(opts) {
    addCss();
    var wrap = document.createElement("span"); wrap.className = "dlm";
    var btn = document.createElement("button"); btn.type = "button"; btn.className = opts.cls || "dlm-link";
    var labelOf = function () { return (typeof opts.label === "function" ? opts.label() : opts.label || "Download") + " \u25be"; }, label = labelOf();
    btn.textContent = label; btn.setAttribute("aria-haspopup", "menu"); btn.setAttribute("aria-expanded", "false");
    var list = document.createElement("div"); list.className = "dlm-menu" + (opts.align === "left" ? " left" : "") + (opts.up ? " up" : "");
    list.setAttribute("role", "menu"); list.hidden = true;
    var busy = false;
    function setStatus(t) { if (opts.status) opts.status.textContent = t; else if (t) btn.title = t; }
    function close() { list.hidden = true; btn.setAttribute("aria-expanded", "false"); }
    FORMATS.forEach(function (f) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "menuitem"); b.dataset.fmt = f[0];
      var t = document.createElement("b"); t.textContent = f[1]; var n = document.createElement("small");
      n.textContent = f[0] === "pdf" && opts.printPdf ? "Opens the print window: choose Save as PDF" : f[2];
      b.appendChild(t); b.appendChild(n);
      b.addEventListener("click", function (e) {
        e.stopPropagation(); close();
        if (busy) return;
        var gs = f[0] === "gslides", tab = gs ? openDrive() : null;
        busy = true; btn.disabled = true; btn.textContent = "Preparing\u2026"; setStatus("Preparing the " + f[1] + " file\u2026");
        Promise.resolve().then(function () { return opts.run(gs ? "pptx" : f[0]); })
          .then(function () {
            setStatus(gs ? GS_DONE + (tab ? "" : " (Open drive.google.com if the tab didn't open.)") : f[0] === "pdf" ? (opts.printPdf ? "" : "Downloaded the PDF.") : "Downloaded the PowerPoint file.");
          })
          .catch(function (err) { setStatus("The file couldn't be made (" + (err && err.message || err) + "). Try again in a minute."); if (!opts.status) alertless(err); })
          .then(function () { busy = false; btn.disabled = false; btn.textContent = labelOf(); });
      });
      list.appendChild(b);
    });
    btn.addEventListener("click", function (e) {
      e.stopPropagation(); var open = list.hidden;
      openMenus.forEach(function (m) { m.close(); });
      list.hidden = !open; btn.setAttribute("aria-expanded", String(open));
      if (open) { var r = btn.getBoundingClientRect(); list.classList.toggle("up", window.innerHeight - r.bottom < 230 && r.top > 230); list.querySelector("button").focus(); }
    });
    wrap.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !list.hidden) { close(); btn.focus(); }
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !list.hidden) {
        var items = Array.prototype.slice.call(list.querySelectorAll("button")), i = items.indexOf(document.activeElement);
        items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus(); e.preventDefault();
      }
    });
    wrap.appendChild(btn); wrap.appendChild(list);
    openMenus.push({ wrap: wrap, close: close });
    wrap.refresh = function () { if (!busy) btn.textContent = labelOf(); };   // re-read a label given as a function
    return wrap;
  }
  function alertless(err) { if (window.console) console.error(err); }

  // Three items for an existing Export menu (engine.js exportMenu items: {label, note, run})
  function formatItems(label, run) {
    return FORMATS.map(function (f) {
      return { label: label + " (" + f[1] + ")", note: f[2], run: function () {
        var tab = f[0] === "gslides" ? openDrive() : null;
        return Promise.resolve(run(f[0] === "gslides" ? "pptx" : f[0])).catch(function (e) { alertless(e); });
      } };
    });
  }

  function saveBlob(blob, fileName) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fileName;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function safe(name) { return String(name || "Adtaxi").replace(/[\\\/:*?"<>|]/g, "").trim() || "Adtaxi"; }

  // Save a PptxGenJS deck without the folder entries its zip carries: Google Drive and other cloud services can refuse a
  // PowerPoint file that has them (PowerPoint itself doesn't mind)
  function saveCleanPptx(pres, fileName) {
    if (!window.JSZip || !pres.write) return pres.writeFile({ fileName: fileName });
    return pres.write({ outputType: "arraybuffer" }).then(function (buf) { return window.JSZip.loadAsync(buf); }).then(function (z) {
      var out = new window.JSZip(), names = Object.keys(z.files).filter(function (n) { return !z.files[n].dir; });
      names.sort(function (a, b) { return (b === "[Content_Types].xml") - (a === "[Content_Types].xml"); });
      return Promise.all(names.map(function (n) { return z.files[n].async("uint8array").then(function (d) { return [n, d]; }); })).then(function (all) {
        all.forEach(function (x) { out.file(x[0], x[1], { createFolders: false }); });
        return out.generateAsync({ type: "blob", compression: "DEFLATE", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
      });
    }).then(function (blob) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fileName;
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      return fileName;
    });
  }
  // pages: [{ src: dataURL, w: points, h: points }] -> one picture per slide, slide size from the first page
  function pagesToPptx(pages, name) {
    return load(LIBS.pptx).then(function () {
      var pres = new window.PptxGenJS(), p0 = pages[0];
      var W = 10, H = Math.round(10 * p0.h / p0.w * 1000) / 1000;
      if (H > 56) { H = 56; W = Math.round(56 * p0.w / p0.h * 1000) / 1000; }
      pres.defineLayout({ name: "PAGE", width: W, height: H }); pres.layout = "PAGE";
      pres.author = "Adtaxi"; pres.company = "Adtaxi"; pres.title = name;
      pages.forEach(function (p, i) {
        var s = pres.addSlide(), r = Math.min(W / p.w, H / p.h), w = p.w * r, h = p.h * r;
        s.background = { color: "FFFFFF" };
        s.addImage({ data: p.src, x: (W - w) / 2, y: (H - h) / 2, w: w, h: h, altText: name + ", page " + (i + 1) });
      });
      return saveCleanPptx(pres, safe(name) + ".pptx");
    });
  }
  function pagesToPdf(pages, name) {
    return load(LIBS.pdf).then(function () {
      var P = window.jspdf.jsPDF, doc = null;
      pages.forEach(function (p) {
        var o = p.w > p.h ? "landscape" : "portrait";
        if (!doc) doc = new P({ unit: "pt", format: [p.w, p.h], orientation: o }); else doc.addPage([p.w, p.h], o);
        doc.addImage(p.src, p.src.indexOf("image/png") > 0 ? "PNG" : "JPEG", 0, 0, p.w, p.h);
      });
      doc.save(safe(name) + ".pdf");
    });
  }

  // A PDF already on the site: PDF = the file itself; PowerPoint = each page drawn by pdf.js onto its own slide
  function pdfPages(url) {
    return load(LIBS.pdfjs).then(function () {
      var lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = LIBS.pdfjs.replace("pdf.min.js", "pdf.worker.min.js");
      return lib.getDocument(url).promise;
    }).then(function (doc) {
      var out = [], chain = Promise.resolve();
      for (var i = 1; i <= doc.numPages; i++) (function (n) {
        chain = chain.then(function () { return doc.getPage(n); }).then(function (pg) {
          var vp1 = pg.getViewport({ scale: 1 }), sc = Math.min(3, 2400 / Math.max(vp1.width, vp1.height)) || 2, vp = pg.getViewport({ scale: sc });
          var c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
          var ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
          return pg.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
            out.push({ src: c.toDataURL("image/jpeg", 0.92), w: vp1.width, h: vp1.height });
          });
        });
      })(i);
      return chain.then(function () { return out; });
    });
  }
  function fromPdfUrl(url, name) {
    var abs = new URL(url, location.href).href;
    return function (fmt) {
      if (fmt === "pdf") { var a = document.createElement("a"); a.href = abs; a.download = safe(name) + ".pdf"; document.body.appendChild(a); a.click(); a.remove(); return Promise.resolve(); }
      return pdfPages(abs).then(function (pages) { return pagesToPptx(pages, name); });
    };
  }

  // Apply the page's @media print rules on screen (for capturing a print layout as a picture). Returns an undo function.
  function printRules(list, out) {
    Array.prototype.forEach.call(list, function (r) {
      if (r.type === 4 && r.media && /\bprint\b/.test(r.media.mediaText) && !/\bscreen\b/.test(r.media.mediaText)) {
        // CSS zoom isn't supported by the capture (text comes out with its spaces lost), so it is left out
        Array.prototype.forEach.call(r.cssRules, function (x) { out.push(x.cssText.replace(/(^|[;{\s])zoom\s*:[^;}]+;?/g, "$1")); });
      } else if (r.cssRules && r.type !== 1) printRules(r.cssRules, out);
    });
  }
  function applyPrintStyles() {
    var out = [];
    Array.prototype.forEach.call(document.styleSheets, function (sh) { try { printRules(sh.cssRules, out); } catch (e) { /* another site's sheet */ } });
    var s = document.createElement("style"); s.id = "dlm-print-emulation"; s.textContent = out.join("\n");
    document.head.appendChild(s);
    return function () { s.remove(); };
  }

  // Capture a node as canvases. opt.width: lay the node out at this CSS width first; opt.page: [w, h] in points to slice
  // the picture into pages of that shape (cut at the widest blank band near each page break).
  function capture(node, opt) {
    opt = opt || {};
    return load(LIBS.h2c).then(function () {
      var swaps = [];
      // html2canvas drops SVG images with no intrinsic size: swap them for PNG copies while capturing
      var imgs = Array.prototype.filter.call(node.querySelectorAll("img"), function (im) { return /\.svg(\?|$)/i.test(im.currentSrc || im.src) && im.offsetWidth; });
      return Promise.all(imgs.map(function (im) {
        return new Promise(function (ok) {
          var w = im.offsetWidth * 3, h = im.offsetHeight * 3, x = new Image();
          x.onload = function () { var c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(x, 0, 0, w, h);
            swaps.push([im, im.getAttribute("src"), im.style.width, im.style.height]);
            im.style.width = im.offsetWidth + "px"; im.style.height = im.offsetHeight + "px"; im.src = c.toDataURL("image/png"); ok(); };
          x.onerror = function () { ok(); }; x.src = im.currentSrc || im.src;
        });
      })).then(function () {
        return window.html2canvas(node, { scale: opt.scale || 2, backgroundColor: "#ffffff", useCORS: true, logging: false,
          windowWidth: opt.windowWidth || Math.max(document.documentElement.clientWidth, node.scrollWidth) });
      }).then(function (canvas) {
        swaps.forEach(function (s) { s[0].src = s[1]; s[0].style.width = s[2]; s[0].style.height = s[3]; });
        return opt.page ? slice(canvas, opt.page) : [canvas];
      }, function (e) { swaps.forEach(function (s) { s[0].src = s[1]; s[0].style.width = s[2]; s[0].style.height = s[3]; }); throw e; });
    });
  }
  function slice(canvas, page) {
    var ph = Math.round(canvas.width * page[1] / page[0]);
    if (canvas.height <= ph * 1.04) return [canvas];
    var ctx = canvas.getContext("2d"), out = [], y = 0;
    function blankRow(r) { var d = ctx.getImageData(0, r, canvas.width, 1).data; for (var i = 0; i < d.length; i += 16) if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) return false; return true; }
    while (y < canvas.height) {
      var end = Math.min(canvas.height, y + ph);
      if (end < canvas.height) { for (var r = end; r > y + ph * 0.6; r--) if (blankRow(r)) { end = r; break; } }
      var c = document.createElement("canvas"); c.width = canvas.width; c.height = ph;
      var cx = c.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, c.width, c.height);
      cx.drawImage(canvas, 0, y, canvas.width, end - y, 0, 0, canvas.width, end - y);
      out.push(c); y = end;
    }
    return out;
  }
  function canvasesToPages(cs, page) {
    return cs.map(function (c) {
      var w = page ? page[0] : c.width / 2, h = page ? page[0] * c.height / c.width : c.height / 2;
      return { src: c.toDataURL("image/jpeg", 0.92), w: w, h: h };
    });
  }
  // getCanvases: function -> Promise of canvases. opt.page: [w, h] points; opt.pdf: function -> Promise (a PDF made another way)
  function fromCanvases(getCanvases, name, opt) {
    opt = opt || {};
    return function (fmt) {
      if (fmt === "pdf" && opt.pdf) return Promise.resolve(opt.pdf());
      return Promise.resolve(getCanvases()).then(function (cs) {
        var pages = canvasesToPages(cs, opt.page);
        return fmt === "pdf" ? pagesToPdf(pages, name) : pagesToPptx(pages, name);
      });
    };
  }

  // The page is already in its print layout (a leave-behind or persona): capture it with the print rules applied, at
  // letter width, as letter-shaped slides. refresh() redraws maps after the width changes.
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function printToPptx(name, refresh) {
    addCss();
    var undo = applyPrintStyles(), b = document.body, st = [b.style.width, b.style.maxWidth, b.style.margin, b.style.background];
    b.style.width = "780px"; b.style.maxWidth = "780px"; b.style.margin = "0"; b.style.background = "#fff";
    function resize() { try { window.dispatchEvent(new Event("resize")); } catch (e) { /* old browser */ } if (refresh) refresh(); }
    function restore() { undo(); b.style.width = st[0]; b.style.maxWidth = st[1]; b.style.margin = st[2]; b.style.background = st[3]; resize(); }
    resize();
    return wait(1300).then(function () { return capture(b, { page: [612, 792], windowWidth: 780 }); })
      .then(function (cs) { restore(); return pagesToPptx(canvasesToPages(cs, [612, 792]), name); }, function (e) { restore(); throw e; });
  }

  window.AdtaxiDownload = { pdfPages: pdfPages, printToPptx: printToPptx, saveCleanPptx: saveCleanPptx, menu: menu, formatItems: formatItems, fromPdfUrl: fromPdfUrl, fromCanvases: fromCanvases, capture: capture,
    applyPrintStyles: applyPrintStyles, pagesToPptx: pagesToPptx, pagesToPdf: pagesToPdf, load: load, LIBS: LIBS, saveBlob: saveBlob, FORMATS: FORMATS };
})();
