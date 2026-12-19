import { NextResponse } from 'next/server';
import { currentUser } from '../../../lib/auth';
import { readAll } from '../../../lib/sheets';
import { permsFor, canRead, people, isMine } from '../../../lib/perms';
import { readOptions } from '../../../lib/options';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  const P = await permsFor(u.email);
  if (!P) return NextResponse.json({ error: 'No access. Ask an admin to add you.' }, { status: 403 });
  try {
    const fresh = new URL(req.url).searchParams.get('fresh') === '1';
    const all = await readAll({ fresh });
    // send only what this person may see
    // send only what this person may see; on hidden pages, still send the items attached to them
    const SECRET = { webcreds: 'websites', cardsecrets: 'cards' };
    const keep = {};
    Object.keys(all.collections).forEach((c) => {
      if (canRead(P, c) || SECRET[c]) return;
      all.collections[c] = all.collections[c].filter((d) => isMine(P, c, d.data));
      keep[c] = new Set(all.collections[c].map((d) => d.id));
    });
    Object.entries(SECRET).forEach(([c, parent]) => {
      if (canRead(P, c)) return;
      all.collections[c] = (all.collections[c] || []).filter((d) => keep[parent] && keep[parent].has(d.id));
    });
    if (!canRead(P, 'details') && all.details) all.details.rows = [];
    return NextResponse.json({ ...all, perms: P, people: await people(), options: await readOptions() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    const m = String((e && e.errors && e.errors[0] && e.errors[0].message) || (e && e.message) || e);
    const hint = /invalid_grant|account not found/i.test(m) ? ' → the service account key in .env.local is wrong or was deleted in Google Cloud. Download a new JSON key and paste its private_key and client_email.'
      : /DECODER|PEM|asn1|key/i.test(m) ? ' → GOOGLE_PRIVATE_KEY is damaged. Paste it again on one line, in double quotes, with the \\n parts.'
      : /permission|PERMISSION_DENIED/i.test(m) ? ' → share the sheet with the service account email as Editor.'
      : /not found|404/i.test(m) ? ' → SHEET_ID is wrong.'
      : /has not been used|disabled/i.test(m) ? ' → turn on the Google Sheets API in your Google Cloud project.'
      : /quota|rate/i.test(m) ? ' → Google limit reached for a minute. Wait 60 seconds and press Try again.'
      : /not configured/i.test(m) ? ' → .env.local is missing or not read. Restart the app.'
      : '';
    return NextResponse.json({ error: m + hint }, { status: 500 });
  }
}
