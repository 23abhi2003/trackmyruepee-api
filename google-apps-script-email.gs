/**
 * Paste this script into https://script.google.com (signed in with your Gmail)
 * -> Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 * Copy the Web App URL and save it on Cloudflare Worker:
 *   cd D:\trackmyrupee-api
 *   npx wrangler secret put GMAIL_WEBHOOK_URL
 */
function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents || "{}");
    var expectedSecret = PropertiesService.getScriptProperties().getProperty("WEBHOOK_SECRET");
    if (expectedSecret && body.secret !== expectedSecret) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "Unauthorized" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    GmailApp.sendEmail(body.to, body.subject, body.text || "", {
      name: "Track My Rupee",
      htmlBody: body.html,
    });

    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
