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

// Called from the page: returns each visit and page view, so the page can filter by time period and visitor.
// Fails for anyone without access to the Sheet.
function getReport() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var vs = ss.getSheetByName("Visits"), ps = ss.getSheetByName("Pages"), ds = ss.getSheetByName("Downloads");
  var iso = function (d) { return d instanceof Date ? d.toISOString() : null; };
  var visits = (vs ? vs.getDataRange().getValues().slice(1) : []).filter(function (r) { return r[1] && r[4] instanceof Date; }).map(function (r) {
    // [email, name, company, start, last activity, pages, seconds]
    return [String(r[1]).toLowerCase(), String(r[2] || ""), String(r[3] || ""), iso(r[4]), iso(r[5]) || iso(r[4]), Number(r[6]) || 0, Number(r[7]) || 0];
  });
  var views = (ps ? ps.getDataRange().getValues().slice(1) : []).filter(function (r) { return r[0] instanceof Date && r[2]; }).map(function (r) {
    // [time, email, page name]
    return [iso(r[0]), String(r[2]).toLowerCase(), pageName_(String(r[3] || ""))];
  });
  var downloads = (ds ? ds.getDataRange().getValues().slice(1) : []).filter(function (r) { return r[0] instanceof Date && r[2]; }).map(function (r) {
    // [time, email, area of the site, file name, format]
    return [iso(r[0]), String(r[2]).toLowerCase(), pageName_(String(r[3] || "")), String(r[5] || ""), String(r[6] || "")];
  });
  return { asOf: new Date().toISOString(), visits: visits, views: views, downloads: downloads };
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
