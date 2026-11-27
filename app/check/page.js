// /check – tests every step between this app and your Google Sheet, one by one.
// Shows only pass / fail messages, never keys or data.
import { getServerSession } from 'next-auth';
import { google } from 'googleapis';
import { authOptions, isAllowed } from '../../lib/auth';
import { permsFor, envAdmins } from '../../lib/perms';

export const dynamic = 'force-dynamic';

const has = (k) => !!String(process.env[k] || '').trim();

async function run() {
  const steps = [];
  const add = (ok, title, detail, fix) => { steps.push({ ok, title, detail, fix }); return ok; };

  // 1. settings file
  const need = ['SHEET_ID', 'GOOGLE_SERVICE_ACCOUNT_EMAIL', 'GOOGLE_PRIVATE_KEY', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'NEXTAUTH_SECRET', 'NEXTAUTH_URL', 'ADMIN_EMAILS'];
  const missing = need.filter((k) => !has(k));
  if (!add(!missing.length, 'Settings file (.env.local) is read', missing.length ? 'Missing: ' + missing.join(', ') : 'All settings are present.',
    'Make sure the file is named exactly .env.local (not .env.local.txt), sits next to package.json, and contains every line. Then stop the app (Ctrl + C) and run npm run dev again.')) return steps;

  // 2. you
  let email = '';
  try { const s = await getServerSession(authOptions); email = (s && s.user && s.user.email) || ''; } catch (e) {}
  const P = email ? await permsFor(email).catch(() => null) : null;
  add(!!P, 'You have access', email ? (P ? `Signed in as ${email}${P.admin ? ' (admin)' : ''}.` : `Signed in as ${email}, but this email has no access.`) : 'Not signed in.',
    email ? `Add ${email} to ADMIN_EMAILS in .env.local (now: ${envAdmins().join(', ') || 'empty'}), then restart the app.` : 'Open http://localhost:3000 and sign in first, then come back to /check.');

  // 3. private key format
  const raw = String(process.env.GOOGLE_PRIVATE_KEY || '');
  const key = raw.replace(/\\n/g, '\n');
  const shape = key.includes('-----BEGIN PRIVATE KEY-----') && key.includes('-----END PRIVATE KEY-----') && key.split('\n').length > 5;
  if (!add(shape, 'Service account key looks right', shape ? 'The key has the right start, end and line breaks.' : (raw.includes('BEGIN') ? 'The key is there but its line breaks (\\n) are missing or it was split over several lines.' : 'The key does not start with -----BEGIN PRIVATE KEY-----.'),
    'Open the downloaded .json file, copy the whole "private_key" value (between its quotes) and paste it on ONE line: GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\nMIIE...\\n-----END PRIVATE KEY-----\\n"')) return steps;

  // 4. Google accepts the service account
  const auth = new google.auth.JWT({ email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL, key, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
  try { await auth.authorize(); add(true, 'Google accepts the service account', 'Signed in to Google as ' + process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL + '.'); }
  catch (e) {
    const m = String(e.message || e);
    add(false, 'Google accepts the service account', m,
      /invalid_grant|account not found/i.test(m) ? 'GOOGLE_SERVICE_ACCOUNT_EMAIL does not match the key, or the key was deleted. Copy "client_email" from the same .json file.'
        : /DECODER|PEM|asn1|key/i.test(m) ? 'The private key is damaged. Copy "private_key" again from the .json file, on one line, inside double quotes.'
        : 'Check your internet connection and the two service account settings.');
    return steps;
  }

  // 5. the sheet
  const sheets = google.sheets({ version: 'v4', auth });
  let meta;
  try {
    meta = (await sheets.spreadsheets.get({ spreadsheetId: process.env.SHEET_ID, fields: 'properties.title,sheets.properties.title' })).data;
    add(true, 'The sheet can be opened', `"${meta.properties.title}" with tabs: ${meta.sheets.map((s) => s.properties.title).join(', ')}.`);
  } catch (e) {
    const m = String((e.errors && e.errors[0] && e.errors[0].message) || e.message || e);
    add(false, 'The sheet can be opened', m,
      /has not been used|is disabled|SERVICE_DISABLED/i.test(m) ? 'Turn on the Google Sheets API in the project "New data view dashboard" (APIs & Services → Library → Google Sheets API → Enable), wait 2 minutes.'
        : /permission|PERMISSION_DENIED|403/i.test(m) ? `Share the sheet with ${process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL} as Editor.`
        : /not found|404/i.test(m) ? 'SHEET_ID is wrong. Copy the long ID from the sheet address: docs.google.com/spreadsheets/d/<THIS PART>/edit'
        : 'See the message above.');
    return steps;
  }

  // 6. the three tabs
  const tabs = meta.sheets.map((s) => s.properties.title);
  const acc = process.env.ACCOUNTS_TAB || 'Accounts';
  for (const t of [acc, 'Websites', 'Cards']) {
    if (!tabs.includes(t)) { add(false, `Tab "${t}" exists`, 'Not found. Tabs in the sheet: ' + tabs.join(', '), t === acc ? 'Rename your accounts tab to "Accounts", or set ACCOUNTS_TAB=<its name> in .env.local.' : `Rename the tab to "${t}" (exact spelling).`); continue; }
    try {
      const v = (await sheets.spreadsheets.values.get({ spreadsheetId: process.env.SHEET_ID, range: `'${t}'!A1:AZ6` })).data.values || [];
      if (t === acc) {
        const h = (v[0] || []).map((x) => String(x).trim().toLowerCase());
        const ok = h.includes('account id');
        add(ok, `Tab "${t}" has its column names in row 1`, ok ? `Row 1: ${(v[0] || []).slice(0, 8).join(' | ')}…` : `Row 1 is: ${(v[0] || []).slice(0, 8).join(' | ') || '(empty)'}`,
          'The Accounts tab must have the column names (Month, Account ID, Account Alias…) in row 1, with the data starting in row 2.');
      } else add(true, `Tab "${t}" can be read`, `${v.length ? 'First rows found.' : 'The tab is empty.'}`);
    } catch (e) { add(false, `Tab "${t}" can be read`, String(e.message || e), 'See the message above.'); }
  }

  // 7. writing
  try {
    await sheets.spreadsheets.values.get({ spreadsheetId: process.env.SHEET_ID, range: `'${acc}'!A1:A1` });
    const r = await sheets.spreadsheets.get({ spreadsheetId: process.env.SHEET_ID, fields: 'sheets.properties.title' });
    add(true, 'Ready', `Everything the dashboard needs works. ${r.data.sheets.some((s) => s.properties.title.startsWith('app_')) ? 'The app_ tabs already exist.' : 'The app_ tabs will be created the first time something is saved.'}`);
  } catch (e) { add(false, 'Ready', String(e.message || e), ''); }
  return steps;
}

export default async function Check() {
  let steps;
  try { steps = await run(); } catch (e) { steps = [{ ok: false, title: 'Unexpected error', detail: String(e.message || e), fix: '' }]; }
  const firstBad = steps.findIndex((s) => !s.ok);
  return (
    <div style={{ minHeight: '100vh', background: '#f4f6fb', fontFamily: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif', padding: '40px 16px' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <h1 style={{ fontSize: 22, margin: '0 0 4px' }}>Connection check</h1>
        <p style={{ color: '#667085', margin: '0 0 22px', fontSize: 14 }}>
          {firstBad < 0 ? 'All steps passed. Open the dashboard and press Sync now.' : `${steps.filter((x) => !x.ok).length} step(s) need fixing. Start with step ${firstBad + 1}, restart the app if you changed .env.local (Ctrl + C, then npm run dev), then reload this page.`}
        </p>
        {steps.map((s, i) => (
          <div key={i} style={{ background: '#fff', borderRadius: 12, padding: '14px 18px', marginBottom: 10, borderLeft: `5px solid ${s.ok ? '#12b76a' : '#f04438'}`, boxShadow: '0 1px 3px rgba(15,23,42,.06)' }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>{s.ok ? '✅' : '❌'} {i + 1}. {s.title}</div>
            <div style={{ color: '#475467', fontSize: 13.5, marginTop: 4, wordBreak: 'break-word' }}>{s.detail}</div>
            {!s.ok && s.fix && <div style={{ background: '#fef3f2', color: '#b42318', borderRadius: 8, padding: '8px 10px', fontSize: 13.5, marginTop: 8 }}><b>How to fix:</b> {s.fix}</div>}
          </div>
        ))}
        <p style={{ fontSize: 13, marginTop: 18 }}><a href="/" style={{ color: '#5b5bd6' }}>← Back to the dashboard</a></p>
      </div>
    </div>
  );
}
