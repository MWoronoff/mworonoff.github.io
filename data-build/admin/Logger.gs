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
 */
var VISITS = "Visits", PAGES = "Pages";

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
