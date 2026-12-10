# Hooking the inquiry form up to a Google Sheet (free, ~5 minutes)

Right now the form **already works** — if nobody sets this up, it opens a
pre-filled email to `bookings@samsalz.org`. But wiring it to a spreadsheet
means leads land automatically, with no email step. Here's how.

## 1. Make the sheet
1. Go to <https://sheets.google.com> and create a new spreadsheet.
   Call it something like **"Website Leads"**. (You can also add a new tab to
   your existing source-of-truth sheet instead — either is fine.)
2. Leave it empty. The script writes the header row the first time a lead
   comes in.

## 2. Add the script
1. In that sheet, click **Extensions → Apps Script**.
2. Delete whatever code is in the editor and paste in **all** of this:

This is the script currently deployed (writes to the **"Website leads"** tab —
note the exact lowercase "leads"; the name must match the tab exactly):

```javascript
// Appends each website lead as a new row in the "Website leads" tab.
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(30000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    // Writes ONLY to the "Website leads" tab (creates it if missing), so leads
    // never land in whatever tab happens to be first.
    var sheet = ss.getSheetByName('Website leads') || ss.insertSheet('Website leads');
    var fields = [
      'submitted_at', 'role', 'name', 'email', 'organization',
      'timeframe', 'audience_size', 'budget', 'message', 'page'
    ];

    // Write the header row once.
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Received'].concat(fields.slice(1)));
    }

    var p = (e && e.parameter) || {};
    var row = [new Date()];
    for (var i = 1; i < fields.length; i++) {
      row.push(p[fields[i]] || '');
    }
    sheet.appendRow(row);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
```

### Optional: email alert on each new lead
To also get emailed when a lead comes in, add this line right after
`sheet.appendRow(row);` above:

```javascript
    MailApp.sendEmail('bookings@samsalz.org', 'New website lead: ' + (p.name || ''),
      fields.map(function (f) { return f + ': ' + (p[f] || ''); }).join('\n'));
```

Heads-up: `MailApp` needs an **extra one-time authorization** (a "send email
as you" permission). After pasting it, click **Run** once in the editor and
approve the Google permission prompt (Review permissions → your account →
Advanced → "Go to … (unsafe)" → Allow), then redeploy a new version. If that
prompt won't complete, the simplest alternative is a Gmail filter on the
"New website lead" subject, or just checking the Website leads tab.

3. Click the **Save** icon.

## 3. Deploy it
1. Click **Deploy → New deployment**.
2. Click the gear next to "Select type" → choose **Web app**.
3. Set:
   - **Execute as:** *Me*
   - **Who has access:** *Anyone*  ← this must be "Anyone", or the form can't reach it
4. Click **Deploy**. Google will ask you to **authorize** — approve it (it's
   your own script writing to your own sheet).
5. Copy the **Web app URL**. It ends in `/exec`.

## 4. Paste the URL into the site
1. Open `script.js`.
2. Near the bottom, find this line:
   ```javascript
   const LEAD_ENDPOINT = ''; // <-- paste your Apps Script /exec URL here
   ```
3. Put your URL between the quotes:
   ```javascript
   const LEAD_ENDPOINT = 'https://script.google.com/macros/s/AKfyc.../exec';
   ```
4. Save, commit, and push. Done — leads now flow into the **Website Leads** tab,
   and the script also emails bookings@samsalz.org on each new lead.

## Already set up? Redeploy after any script change
If you edit the script, the old version keeps running until you redeploy:
**Deploy → Manage deployments → pencil (Edit) → Version: New version → Deploy.**
The `/exec` URL stays the same.

Deploy settings that work: **Execute as: Me** + **Who has access: Anyone**
(not "Anyone with Google account" — that forces a login and returns 403).

## Note on the budget ranges
The budget tiers in the form (Under $1,500 / $1,500–$3,500 / $3,500–$7,500 /
$7,500+) are placeholders. Edit them in `index.html` (search for `lead-budget`)
to match your actual speaking-fee tiers.
