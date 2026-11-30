// Your own Websites and Cards tabs as the one true copy.
//
// Websites tab: a header row containing "Website Link" (it does not have to be row 1),
//   columns such as #, Account ID, Account Alias, Account Status, Detailed Status,
//   Website Link, Geo, IP / Root Password, Vendor, Created By, Comment.
// Cards tab: no header row; columns A = Account ID, B = card number, C = expiry, D = CVV, E = note.
//
// Record ids are derived from the row content, the same way the dashboard always did:
//   website  "w-" + link        card  "c-" + Account ID     (+ "-2", "-3" … for repeats)
// Everything the tabs have no column for (Assigned to, card label, freeze status …)
// is kept in the app_websites / app_cards tabs under the same id.

export const ik = (v) => String(v ?? '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'x';
const low = (s) => String(s ?? '').trim().toLowerCase();

export const WEB_COLS = {
  acc: ['account id'],
  link: ['website link', 'link', 'website'],
  geo: ['geo'],
  secret: ['ip / root password', 'ip / root pass', 'ip/root password', 'ip / password'],
  vendor: ['vendor'],
  by: ['created by'],
  note: ['note', 'notes'],
  comment: ['comment', 'comments'],
  action: ['domain action'],
};
export const WEB_INFO = { alias: ['account alias'], status: ['account status'], detailed: ['detailed status'], num: ['#'] };
export const CARD_POS = { code: 0, number: 1, exp: 2, cvv: 3 };

// ---------- Websites ----------
export function parseWebsites(values) {
  const v = values || [];
  let h = -1;
  for (let i = 0; i < Math.min(v.length, 30); i++) if ((v[i] || []).some((c) => WEB_COLS.link.slice(0, 1).includes(low(c)))) { h = i; break; }
  if (h < 0) for (let i = 0; i < Math.min(v.length, 30); i++) if ((v[i] || []).some((c) => WEB_COLS.link.includes(low(c)))) { h = i; break; }
  if (h < 0) return { headerRow: 0, cols: {}, recs: [] };
  const hs = (v[h] || []).map(low);
  const cols = {};
  [...Object.entries(WEB_COLS), ...Object.entries(WEB_INFO)].forEach(([f, names]) => { const i = hs.findIndex((x) => names.includes(x)); if (i >= 0) cols[f] = i; });
  const seen = {};
  const recs = [];
  for (let r = h + 1; r < v.length; r++) {
    const row = v[r] || [];
    const g = (f) => (cols[f] === undefined ? '' : String(row[cols[f]] ?? '').trim());
    if (!g('link') && !g('acc')) continue;
    const base = 'w-' + ik(g('link') || 'nolink-' + g('acc'));
    seen[base] = (seen[base] || 0) + 1;
    const id = seen[base] > 1 ? base + '-' + seen[base] : base;
    const d = { link: g('link'), acc: g('acc'), geo: g('geo'), vendor: g('vendor'), by: g('by') };
    if (g('note')) d.note = g('note');
    if (g('comment')) d.comment = g('comment');
    if (g('action')) d.action = g('action');
    const secret = g('secret');
    recs.push({ id, row: r + 1, data: d, secret: secret && secret !== '-' ? secret : '' });
  }
  return { headerRow: h + 1, cols, recs, seen };
}

// ---------- Cards ----------
export function parseCards(values) {
  const v = values || [];
  const seen = {};
  const recs = [];
  v.forEach((row, r) => {
    row = row || [];
    const code = String(row[0] ?? '').trim();
    if (!code) return;
    // skip a header row if someone adds one later
    if (r === 0 && /account/i.test(code) && !/\d{6,}/.test(String(row[1] ?? ''))) return;
    const base = 'c-' + ik(code);
    seen[base] = (seen[base] || 0) + 1;
    const id = seen[base] > 1 ? base + '-' + seen[base] : base;
    const number = String(row[1] ?? '').replace(/\s/g, '');
    recs.push({ id, row: r + 1, code, number, exp: String(row[2] ?? '').trim(), cvv: String(row[3] ?? '').trim(), note: String(row[4] ?? '').trim() });
  });
  return { recs, seen };
}

export const isWebTabField = (k) => k in WEB_COLS;
export const CARD_TAB_FIELDS = new Set(['code', 'exp', 'note']);
export const CARD_DERIVED = new Set(['last4']);
