/**
 * Trade AI – creator applications
 * Receives the landing page form, adds a row to the "Candidatures" tab,
 * and notifies the head of setting right away (email and/or Slack).
 *
 * Setup: see apps-script/README.md
 */

// ====== CONFIG ======
// Who gets the "new applicant" alert. Several addresses: separate with commas.
const NOTIFY_EMAILS = "";            // e.g. "guillaume@gettrade.ai"
// Optional: Slack incoming webhook (https://api.slack.com/messaging/webhooks)
const SLACK_WEBHOOK_URL = "";        // e.g. "https://hooks.slack.com/services/XXX/YYY/ZZZ"
// Re-alert if an applicant is still "Nouveau" after this many minutes (needs installReminder()).
const REMIND_AFTER_MINUTES = 5;
// ====================

const SHEET_NAME = "Candidatures";
const STATUS_NEW = "Nouveau";
const COL = { received: 1, status: 2, contacted: 3, firstName: 5, whatsapp: 6, email: 8 };
// Columns H..U, in order (D and G are formulas in the header row, never written here)
const TAIL_FIELDS = ["email", "location", "social_link", "paid_before", "paid_before_details",
  "ugc_before", "lifetime_views", "started_posting", "on_camera", "current_job", "career",
  "referred_by", "source", "page"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (data.website) return json_({ ok: true });            // honeypot: bots fill it, people don't
    if (!data.first_name || !data.whatsapp) return json_({ ok: false, error: "missing fields" });

    const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
    const row = nextRow_(sheet);
    const now = new Date();

    sheet.getRange(row, COL.received, 1, 2).setValues([[now, STATUS_NEW]]);
    sheet.getRange(row, COL.firstName, 1, 2).setValues([[clean_(data.first_name), asText_(data.whatsapp)]]);
    sheet.getRange(row, COL.email, 1, TAIL_FIELDS.length)
      .setValues([TAIL_FIELDS.map(k => clean_(data[k]))]);

    notify_(data, row);
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Health check: open the web app URL in a browser, you should see {"ok":true}
function doGet() {
  return json_({ ok: true, service: "trade-ai-applications" });
}

/**
 * When the setter changes the status of a "Nouveau" row, stamp "Contacté le".
 * The "Minutes avant contact" column and the Speed to lead tab update by themselves.
 */
function onEdit(e) {
  const r = e.range, sheet = r.getSheet();
  if (sheet.getName() !== SHEET_NAME || r.getColumn() !== COL.status || r.getRow() < 2) return;
  const contacted = sheet.getRange(r.getRow(), COL.contacted);
  if (e.value && e.value !== STATUS_NEW && !contacted.getValue()) contacted.setValue(new Date());
}

/** Optional: run once from the editor to re-alert on leads still "Nouveau" after REMIND_AFTER_MINUTES. */
function installReminder() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === "remindUncontacted")
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("remindUncontacted").timeBased().everyMinutes(5).create();
}

function remindUncontacted() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  const last = nextRow_(sheet) - 1;
  if (last < 2) return;
  const rows = sheet.getRange(2, 1, last - 1, 6).getValues();
  const props = PropertiesService.getScriptProperties();
  const late = [];
  rows.forEach((r, i) => {
    const mins = (Date.now() - new Date(r[0]).getTime()) / 60000;
    const key = "reminded_" + (i + 2) + "_" + new Date(r[0]).getTime();
    if (r[1] === STATUS_NEW && mins >= REMIND_AFTER_MINUTES && mins < 24 * 60 && !props.getProperty(key)) {
      late.push(`${r[4]} (${Math.round(mins)} min) ${waLink_(r[5])}`);
      props.setProperty(key, "1");
    }
  });
  if (!late.length) return;
  const text = `⏰ ${late.length} candidat(s) pas encore contacté(s) :\n` + late.join("\n") + `\n${sheetUrl_()}`;
  send_("⏰ Candidats en attente", text);
}

// ---------- helpers ----------

function notify_(d, row) {
  const name = clean_(d.first_name);
  const subject = `🔥 Nouveau candidat : ${name} (${d.location || "?"}, ${d.lifetime_views || "?"} vues)`;
  const lines = [
    `Nouveau candidat sur la landing créateurs. Objectif : le contacter en moins de ${REMIND_AFTER_MINUTES} min.`,
    ``,
    `Prénom : ${name}`,
    `WhatsApp : ${d.whatsapp}  →  ${waLink_(d.whatsapp)}`,
    `Email : ${d.email || "-"}`,
    `Compte : ${d.social_link || "-"}`,
    `Localisation : ${d.location || "-"}`,
    `Déjà payé pour du contenu : ${d.paid_before || "-"}${d.paid_before_details ? " (" + d.paid_before_details + ")" : ""}`,
    `UGC avant : ${d.ugc_before || "-"}`,
    `Vues organiques totales : ${d.lifetime_views || "-"}`,
    `Poste depuis : ${d.started_posting || "-"}`,
    `Face caméra : ${d.on_camera || "-"}`,
    `Situation : ${d.current_job || "-"}  |  Ambition : ${d.career || "-"}`,
    `Envoyé par : ${d.referred_by || "-"}`,
    ``,
    `Passe le statut à "Contacté" dans le Sheet dès que c'est fait (ligne ${row}) : ${sheetUrl_()}`,
  ];
  send_(subject, lines.join("\n"));
}

function send_(subject, text) {
  if (NOTIFY_EMAILS) {
    try { MailApp.sendEmail({ to: NOTIFY_EMAILS, subject: subject, body: text }); }
    catch (err) { console.error("email", err); }
  }
  if (SLACK_WEBHOOK_URL) {
    try {
      UrlFetchApp.fetch(SLACK_WEBHOOK_URL, {
        method: "post", contentType: "application/json", muteHttpExceptions: true,
        payload: JSON.stringify({ text: `*${subject}*\n${text}` }),
      });
    } catch (err) { console.error("slack", err); }
  }
}

function nextRow_(sheet) {
  // Uses column A only, because D and G hold array formulas that span the whole column.
  const values = sheet.getRange("A:A").getValues();
  let last = values.length;
  while (last > 1 && values[last - 1][0] === "") last--;
  return last + 1;
}

function clean_(v) {
  if (v === undefined || v === null) return "";
  const s = String(v).slice(0, 1000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;   // never let an answer run as a formula
}
function asText_(v) { return "'" + String(v || "").slice(0, 40); }
function waLink_(phone) { return "https://wa.me/" + String(phone || "").replace(/[^0-9]/g, ""); }
function sheetUrl_() { return SpreadsheetApp.getActive().getUrl(); }
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
