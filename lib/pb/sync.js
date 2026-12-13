// Copies MongoDB postbacks into the Google Sheet tab "Raw_Postback_data".
//  - Sheet empty  -> copies every postback once.
//  - Otherwise    -> finds the last conversion in the sheet (newest createdAT) and adds only
//                    the postbacks created after it. Rows already there are never changed.
//  - Full check   -> re-reads everything: adds what is missing and updates changed rows
//                    (only the columns that come from MongoDB; your own columns are kept).
// MongoDB is only read. Only this one tab is written.

const SHOW_TZ = () => process.env.APP_TIMEZONE || 'Asia/Baku';

// "2026-05-10 00:17:16" in the chosen time zone
export function fmtDate(d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: SHOW_TZ(), year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

// "2026-05-10 00:17:16" written in the chosen time zone -> Date (inverse of fmtDate)
export function parseShown(t) {
  const m = String(t || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return null;
  const asUtc = Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
  let d = new Date(asUtc);
  for (let i = 0; i < 2; i++) { const back = parseShown.raw(fmtDate(d)); d = new Date(d.getTime() + (asUtc - back)); }
  return d;
}
parseShown.raw = (t) => { const m = t.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})/); return Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]); };

export function cellText(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return fmtDate(v);
  if (typeof v === 'object' && typeof v.toHexString === 'function') return v.toHexString(); // ObjectId
  if (typeof v === 'object') return JSON.stringify(v);
  return String(v);
}

const colLetter = (n) => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const qt = (t) => `'${String(t).replace(/'/g, "''")}'`;


/**
 * @param {object} o
 * @param {import('mongodb').Collection} o.collection
 * @param {object} o.sheets   googleapis sheets client (google.sheets({version:'v4'}))
 * @param {string} o.sheetId
 * @param {string} [o.tab]
 * @param {boolean} [o.full]  re-check every postback and update changed rows
 */
export async function syncPostbacks({ collection, sheets, sheetId, tab = 'Raw_Postback_data', full = false, log = () => {} }) {
  const t0 = Date.now();
  // 1) read what the tab has now
  const got = await sheets.spreadsheets.values.get({ spreadsheetId: sheetId, range: qt(tab), valueRenderOption: 'FORMATTED_VALUE' });
  const v = got.data.values || [];
  let headers = (v[0] || []).map((h) => String(h ?? '').trim());
  if (!headers.some(Boolean)) throw new Error(`The "${tab}" tab has no header row`);

  // make sure there is an "_id" column (it keeps rows unique)
  let idCol = headers.findIndex((h) => h.toLowerCase() === '_id');
  if (idCol < 0) {
    idCol = headers.length; while (idCol > 0 && !headers[idCol - 1]) idCol--;
    headers[idCol] = '_id';
    await sheets.spreadsheets.values.update({ spreadsheetId: sheetId, range: `${qt(tab)}!${colLetter(idCol)}1`, valueInputOption: 'RAW', requestBody: { values: [['_id']] } });
    log('Added the "_id" column in ' + colLetter(idCol) + '1');
  }
  const width = headers.length;
  const lastCol = colLetter(width - 1);

  // rows already there: _id -> { row number, values }
  const have = new Map();
  let lastRow = 1;
  for (let i = 1; i < v.length; i++) {
    const r = v[i] || [];
    if (r.some((c) => String(c ?? '').trim() !== '')) lastRow = i + 1;
    const id = String(r[idCol] ?? '').trim();
    if (id) have.set(id, { row: i + 1, values: r });
  }
  const empty = have.size === 0;

  // 2) the last conversion already in the sheet = the newest createdAT
  const hi = (name) => headers.findIndex((h) => h.toLowerCase() === name);
  const cCol = hi('createdat');
  // real MongoDB field name (the sheet header case may differ)
  const sample = await collection.findOne({}, { sort: { _id: -1 } }) || {};
  const cField = Object.keys(sample).find((k) => k.toLowerCase() === 'createdat') || 'createdAt';
  let last = '';
  if (cCol >= 0) for (const { values: r } of have.values()) { const c = String(r[cCol] ?? '').trim(); if (c > last) last = c; } // "YYYY-MM-DD HH:MM:SS" sorts as text

  // 3) read MongoDB: only postbacks from that moment on (the same second is included because the sheet
  //    has no milliseconds; postbacks already in the sheet are skipped by _id). Old rows are never updated.
  let query = {};
  if (!empty && !full) {
    if (cCol < 0) throw new Error('The "' + tab + '" tab needs a "createdAT" column');
    const d = parseShown(last);
    if (d) query = { [cField]: { $gte: d } };
  }
  const docs = await collection.find(query).sort({ [cField]: 1, _id: 1 }).toArray();
  // each sheet column takes the MongoDB field with the same name, ignoring upper/lower case,
  // checked per postback (some postbacks may say "clickId", others "clickid")
  const want = headers.map((h) => String(h || '').trim().toLowerCase());
  const toRow = (d) => {
    const lk = {}; for (const k of Object.keys(d)) { const l = k.toLowerCase(); if (!(l in lk) || d[lk[l]] === '' || d[lk[l]] == null) lk[l] = k; }
    return want.map((w, j) => (w ? cellText(d[headers[j]] ?? d[lk[w]]) : ''));
  };

  // columns that come from MongoDB; every other column (e.g. "Fixed Brand Name", "Correct Account Name")
  // belongs to the sheet and is never overwritten
  const fromMongo = new Set();
  for (const d of docs.length ? docs : [sample]) for (const k of Object.keys(d)) { const j = want.indexOf(k.toLowerCase()); if (j >= 0) fromMongo.add(j); }
  fromMongo.add(idCol);

  // 4) compare
  const add = [], upd = [];
  for (const d of docs) {
    const id = cellText(d._id);
    let row = toRow(d);
    const cur = have.get(id);
    if (!cur) { add.push(row); have.set(id, { row: -1, values: row }); continue; }
    if (!full) continue; // normal sync only adds new postbacks
    row = row.map((x, j) => (fromMongo.has(j) ? x : String(cur.values[j] ?? ''))); // keep the sheet's own columns
    const same = [...fromMongo].every((j) => String(cur.values[j] ?? '').trim() === String(row[j] ?? '').trim());
    if (!same) upd.push({ range: `${qt(tab)}!A${cur.row}:${lastCol}${cur.row}`, values: [row] });
  }

  // 5) write: changed rows in one call, new rows added under the last row
  if (upd.length) {
    for (let i = 0; i < upd.length; i += 500) {
      await sheets.spreadsheets.values.batchUpdate({ spreadsheetId: sheetId, requestBody: { valueInputOption: 'RAW', data: upd.slice(i, i + 500) } });
    }
  }
  if (add.length) {
    for (let i = 0; i < add.length; i += 5000) {
      const part = add.slice(i, i + 5000);
      await sheets.spreadsheets.values.append({
        spreadsheetId: sheetId, range: `${qt(tab)}!A${lastRow + 1}:${lastCol}`,
        valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS', requestBody: { values: part },
      });
      lastRow += part.length;
    }
  }
  const res = { mode: empty ? 'first full upload' : full ? 'full check' : 'after ' + (last || '—'), after: last, checked: docs.length, added: add.length, updated: upd.length, rowsInSheet: have.size, seconds: +((Date.now() - t0) / 1000).toFixed(1) };
  log(`${res.mode}: checked ${res.checked}, added ${res.added}, updated ${res.updated} (${res.seconds}s)`);
  return res;
}


// currency names as written in the sheet: EURO -> EUR, DOLLAR -> USD, POUND -> GBP
const CUR_MAP = { EURO: 'EUR', EUROS: 'EUR', '€': 'EUR', DOLLAR: 'USD', DOLLARS: 'USD', $: 'USD', POUND: 'GBP', POUNDS: 'GBP', '£': 'GBP' };
export const curCode = (x) => { const s = String(x ?? '').trim().toUpperCase(); return CUR_MAP[s] || s; };
