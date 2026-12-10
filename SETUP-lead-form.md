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

```javascript
// Appends each website lead as a new row. Deploy as a Web App (see steps).
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(30000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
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
4. Save, commit, and push. Done — leads now flow into the sheet.

## Optional: get an email the moment a lead comes in
Add this inside `doPost`, right after `sheet.appendRow(row);`:

```javascript
MailApp.sendEmail('bookings@samsalz.org',
  'New website lead: ' + (p.name || ''),
  fields.map(function (f) { return f + ': ' + (p[f] || ''); }).join('\n'));
```

Re-deploy (**Deploy → Manage deployments → edit → New version**) after any
script change, or the old version keeps running.

## Note on the budget ranges
The budget tiers in the form (Under $1,500 / $1,500–$3,500 / $3,500–$7,500 /
$7,500+) are placeholders. Edit them in `index.html` (search for `lead-budget`)
to match your actual speaking-fee tiers.
