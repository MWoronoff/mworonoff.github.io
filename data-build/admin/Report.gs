/**
 * Adtaxi Market Analyzers: site activity report (private).
 * A separate Apps Script project (script.new), not the logger.
 * Set SHEET_ID below to the "Analyzer site visits" Sheet's ID (the long code in its address).
 * Deploy > New deployment > Web app: Execute as "User accessing the web app",
 *   Who has access "Anyone with Google account" (or anyone in your company's domain).
 * Because it runs as the person opening it, only people the Sheet is shared with can see any data.
 */
var SHEET_ID = "PASTE_THE_SHEET_ID_HERE";

function doGet() {
  return HtmlService.createTemplateFromFile("Report").evaluate()
    .setTitle("Analyzer site activity")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

// Called from the page: returns users and summary figures. Fails for anyone without access to the Sheet.
function getReport() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var vs = ss.getSheetByName("Visits"), ps = ss.getSheetByName("Pages");
  var visits = vs ? vs.getDataRange().getValues().slice(1) : [];
  var pages = ps ? ps.getDataRange().getValues().slice(1) : [];
  var users = {}, weeks = {}, top = {};
  visits.forEach(function (r) {
    var email = String(r[1] || "").toLowerCase(); if (!email) return;
    var u = users[email] || (users[email] = { email: email, name: "", company: "", visits: 0, pages: 0, seconds: 0, first: null, last: null });
    if (r[2]) u.name = String(r[2]); if (r[3]) u.company = String(r[3]);
    u.visits += 1; u.pages += Number(r[6]) || 0; u.seconds += Number(r[7]) || 0;
    var st = r[4] instanceof Date ? r[4] : null, la = r[5] instanceof Date ? r[5] : st;
    if (st && (!u.first || st < u.first)) u.first = st;
    if (la && (!u.last || la > u.last)) u.last = la;
    if (st) { var wk = weekStart_(st); weeks[wk] = (weeks[wk] || 0) + 1; }
  });
  pages.forEach(function (r) { var p = pageName_(String(r[3] || "")); if (p) top[p] = (top[p] || 0) + 1; });
  var list = Object.keys(users).map(function (k) {
    var u = users[k];
    u.first = u.first ? u.first.toISOString() : null; u.last = u.last ? u.last.toISOString() : null;
    return u;
  }).sort(function (a, b) { return (b.last || "").localeCompare(a.last || ""); });
  return {
    asOf: new Date().toISOString(),
    users: list,
    weeks: Object.keys(weeks).sort().map(function (k) { return [k, weeks[k]]; }),
    pages: Object.keys(top).map(function (k) { return [k, top[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 10)
  };
}

function weekStart_(d) {
  var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - x.getDay());
  return Utilities.formatDate(x, Session.getScriptTimeZone(), "yyyy-MM-dd");
}
// "/auto/index.html" -> "Auto"; "/analyzers/" -> "Home page"
function pageName_(path) {
  var p = path.split("?")[0].split("#")[0].replace(/index\.html$/, "").replace(/\/+$/, "");
  if (!p || p === "/analyzers") return "Home page";
  var parts = p.split("/").filter(String), area = parts[0] || "";
  var NAMES = { analyzers: "Hub", auto: "Auto", "apartment-analyzer": "Apartments", financial: "Financial", franchise: "Franchise",
    "furniture-analyzer": "Furniture", healthcare: "Healthcare", "higher-ed": "Higher education", "home-services": "Home services",
    legal: "Legal", restaurants: "Restaurants", ecommerce: "Ecommerce", travel: "Travel", TV: "TV-to-Digital", "crm-analyzer": "Customer Analysis", "media-mix": "Media Mix Planner",
    radius: "ZIP Radius Audience Builder", "zip-analyzer": "ZIP Analyzer", reports: "Reports" };
  var label = NAMES[area] || area.replace(/-/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  var rest = parts.slice(1).join("/").replace(/\.html$/, "");
  if (rest === "radius") rest = "Trade Area Tool";
  return rest ? label + ": " + rest : label;
}
