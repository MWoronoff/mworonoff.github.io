/**
 * Adtaxi Market Analyzers: visit logger.
 * Paste into Extensions > Apps Script of the "Analyzer site visits" Google Sheet.
 * Deploy > New deployment > Web app: Execute as "Me", Who has access "Anyone".
 * The site sends a short note on each page view and a check-in every 60 seconds while a page is on screen.
 * Nothing is ever read back through this web app: it only writes. The report is a separate, private web app.
 *
 * Sheets (created on first use):
 *   Visits: Visit ID | Email | Name | Company | Start | Last activity | Pages | Seconds
 *   Pages:  Time | Visit ID | Email | Page | View
 *   Errors: Time | Email | Name | Company | Page | View | Kind | Message | Browser | Width
 *   Downloads: Time | Visit ID | Email | Page | View | File | Format
 *
 * Problem emails: an "error" entry (a script error, or a page still loading after 25 seconds) also emails the script's
 * owner, at most once an hour for the same page; that email counts how many users have hit it so far.
 */
var VISITS = "Visits", PAGES = "Pages", ERRORS = "Errors", DOWNLOADS = "Downloads";

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out_("bad request"); }
  if (!d || !d.v || !d.e) return out_("bad request");
  var lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (err) { return out_("busy"); }
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet(), now = new Date();
    var vs = sheet_(ss, VISITS, ["Visit ID", "Email", "Name", "Company", "Start", "Last activity", "Pages", "Seconds"]);
    var row = findRow_(vs, String(d.v));
    var email = clip_(d.e, 120).toLowerCase(), name = clip_(d.n, 80), company = clip_(d.c, 80);
    if (d.t === "view") {
      var ps = sheet_(ss, PAGES, ["Time", "Visit ID", "Email", "Page", "View"]);
      ps.appendRow([now, String(d.v), email, clip_(d.p, 200), clip_(d.m, 20)]);
      if (row) {
        vs.getRange(row, 6, 1, 2).setValues([[now, (Number(vs.getRange(row, 7).getValue()) || 0) + 1]]);
      } else {
        vs.appendRow([String(d.v), email, name, company, now, now, 1, 0]);
      }
    } else if (d.t === "error") {
      var es = sheet_(ss, ERRORS, ["Time", "Email", "Name", "Company", "Page", "View", "Kind", "Message", "Browser", "Width"]);
      es.appendRow([now, email, name, company, clip_(d.p, 200), clip_(d.m, 20), clip_(d.k, 20), clip_(d.x, 400), clip_(d.ua, 200), Number(d.w) || ""]);
      alert_(d, email, name, company);
    } else if (d.t === "download") {
      var ds = sheet_(ss, DOWNLOADS, ["Time", "Visit ID", "Email", "Page", "View", "File", "Format"]);
      ds.appendRow([now, String(d.v), email, clip_(d.p, 200), clip_(d.m, 20), clip_(d.f, 160), clip_(d.x, 20)]);
    } else if (d.t === "ping" && row) {
      var add = Math.max(0, Math.min(Number(d.s) || 0, 120));   // at most 2 minutes per check-in
      vs.getRange(row, 6).setValue(now);
      vs.getRange(row, 8).setValue((Number(vs.getRange(row, 8).getValue()) || 0) + add);
    }
    return out_("ok");
  } finally {
    lock.releaseLock();
  }
}

// One email per page and problem per hour; later reports in that hour only add to the count shown in the next email
function alert_(d, email, name, company) {
  try {
    var page = clip_(d.p, 200), msg = clip_(d.x, 400), kind = clip_(d.k, 20);
    var key = "err:" + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, page.split("#")[0].split("?")[0]));   // one page = one problem
    var cache = CacheService.getScriptCache(), props = PropertiesService.getScriptProperties();
    var users = JSON.parse(props.getProperty(key) || "[]");
    if (users.indexOf(email) < 0) users.push(email);
    props.setProperty(key, JSON.stringify(users.slice(-50)));
    if (cache.get(key)) return;   // already emailed about this within the hour
    cache.put(key, "1", 3600);
    var to = Session.getEffectiveUser().getEmail();
    var where = page.split("?")[0] || "(unknown page)";
    var subject = "MAPPi problem: " + (kind === "stuck" ? "a page didn't finish loading" : "a page hit an error") + " (" + where + ")";
    var body = [
      (name || email) + " (" + email + (company ? ", " + company : "") + ") hit a problem on the MAPPi site.",
      "",
      "Page: https://mworonoff.github.io" + page,
      "View: " + (d.m || ""),
      "What happened: " + (kind === "stuck" ? "The page was still loading after 25 seconds." : "Script error (" + kind + ")."),
      "Details: " + msg,
      "Browser: " + clip_(d.ua, 200) + (d.w ? " (" + d.w + "px wide)" : ""),
      "",
      "Users affected so far: " + users.length + " (" + users.join(", ") + ")",
      "Full list: the Errors tab of the \"Analyzer site visits\" Sheet."
    ].join("\n");
    MailApp.sendEmail(to, subject, body);
  } catch (err) { /* an email problem must never stop the logging */ }
}

function sheet_(ss, name, header) {
  var sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(header); sh.setFrozenRows(1); }
  return sh;
}
function findRow_(sh, id) {
  var hit = sh.getRange("A:A").createTextFinder(id).matchEntireCell(true).findNext();
  return hit ? hit.getRow() : 0;
}
function clip_(v, n) { return String(v == null ? "" : v).slice(0, n); }
function out_(msg) { return ContentService.createTextOutput(msg).setMimeType(ContentService.MimeType.TEXT); }
