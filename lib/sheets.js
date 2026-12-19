// Google Sheets data layer.
//
// The spreadsheet is the database:
//   - "Accounts" tab (your own tab): read live, and edits are written back cell by cell.
//   - "app_<collection>" tabs (created automatically): websites, cards, tasks, website
//     requests, card secrets, IP / root passwords and the other dashboard data.
//     Row 1 holds the field names, column A the record id.
//   - "app_log" tab: one line per change with time and the signed-in email.
//
// Everything runs on the server with a Google service account. The browser never
// sees the service account key.

import { google } from 'googleapis';
import { ik, parseWebsites, parseCards, WEB_COLS, CARD_TAB_FIELDS, CARD_DERIVED } from './tabs';

export const SHEET_ID = process.env.SHEET_ID || '';
export const ACCOUNTS_TAB = process.env.ACCOUNTS_TAB || 'Accounts';
const PREFIX = 'app_';
const LOG_TAB = 'app_log';

// Collections the dashboard stores in app_ tabs.
export const COLLECTIONS = ['websites', 'webcreds', 'cards', 'cardsecrets', 'tasks', 'webreqs', 'requests', 'reqmeta', 'users'];
// Tabs the dashboard may read raw (for importing your Websites / Cards tabs).
export const WEBSITES_TAB = process.env.WEBSITES_TAB || 'Websites';
export const CARDS_TAB = process.env.CARDS_TAB || 'Cards';
export const GOOGLE_TAB = process.env.GOOGLE_TAB || 'Google_Accounts';
export const DETAILS_TAB = process.env.DETAILS_TAB || 'Account Details';
// Starter columns for the Account Details tab. Rename, add or remove columns in the sheet as you like:
// the details pop-up is built from row 1 of that tab. The first column must stay "Account ID".
export const DETAIL_HEADERS = ['Account ID', 'Company Name', 'Registration Number', 'VAT Number', 'Company Address', 'Company Website', 'First Name', 'Last Name', 'Date of Birth', 'Place of Birth', 'Nationality', 'Passport / ID Number', 'Home Address', 'City', 'Country', 'Phone Number', 'Email', 'Email Password', 'Bank Name', 'IBAN', 'Notes', 'Updated At', 'Updated By'];
export const RAW_TABS = [WEBSITES_TAB, CARDS_TAB, ACCOUNTS_TAB];

let _api = null;
export function api() {
  if (_api) return _api;
  if (process.env.SHEETS_MOCK && process.env.NODE_ENV !== 'production') {
    _api = withRetry(require('./mockSheets').mockSheets());
    return _api;
  }
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  if (!email || !key || !SHEET_ID) throw new Error('Google Sheets is not configured: set SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY.');
  const auth = new google.auth.JWT({ email, key, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
  _api = withRetry(google.sheets({ version: 'v4', auth }));
  return _api;
}

// Google allows about 60 reads and 60 writes a minute for the service account.
// When several people work at once and Google says "slow down" (429) or has a hiccup (5xx),
// wait a moment and try again instead of failing the save.
const RETRY_WAIT = [700, 1500, 3000, 6000, 10000];
function retryable(e) {
  const st = Number((e && (e.code || e.status || (e.response && e.response.status))) || 0);
  return st === 429 || st === 500 || st === 502 || st === 503 || st === 504 || /rate limit|quota|ECONNRESET|ETIMEDOUT|socket hang up/i.test(String(e && e.message));
}
function withRetry(obj) {
  // The proxy wraps an empty object (not the Google client itself), so it can hand back
  // wrapped versions of the client's read-only parts without breaking JavaScript's rules.
  const t = obj;
  return new Proxy({}, {
    get(_, k) {
      const v = t[k];
      if (typeof v === 'function') {
        return async (...a) => {
          for (let i = 0; ; i++) {
            try { return await v.apply(t, a); } catch (e) {
              if (i >= RETRY_WAIT.length || !retryable(e)) throw e;
              await new Promise((r) => setTimeout(r, RETRY_WAIT[i] + Math.random() * 400));
            }
          }
        };
      }
      return v && typeof v === 'object' ? withRetry(v) : v;
    },
  });
}

// ---------- helpers ----------
const q = (t) => `'${String(t).replace(/'/g, "''")}'`;
function colName(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
const low = (s) => String(s ?? '').trim().toLowerCase();

let metaCache = { at: 0, sheets: null };
async function sheetList(force) {
  if (!force && metaCache.sheets && Date.now() - metaCache.at < 60000) return metaCache.sheets;
  const r = await api().spreadsheets.get({ spreadsheetId: SHEET_ID, fields: 'properties.title,sheets.properties(sheetId,title,gridProperties(rowCount,columnCount))' });
  metaCache = { at: Date.now(), sheets: r.data.sheets.map((s) => s.properties), title: r.data.properties && r.data.properties.title };
  return metaCache.sheets;
}
export async function sheetTitle() { await sheetList(); return metaCache.title || 'Google Sheet'; }

async function ensureTab(title) {
  const list = await sheetList();
  const f = list.find((s) => s.title === title);
  if (f) return f;
  await api().spreadsheets.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { requests: [{ addSheet: { properties: { title } } }] } });
  const l2 = await sheetList(true);
  return l2.find((s) => s.title === title);
}

// Make sure a tab is at least rows x cols big before writing into it.
async function ensureGrid(title, rows, cols) {
  const t = (await sheetList(true)).find((s) => s.title === title);
  if (!t) return;
  const g = t.gridProperties || {};
  const requests = [];
  if (g.rowCount && rows > g.rowCount) requests.push({ appendDimension: { sheetId: t.sheetId, dimension: 'ROWS', length: rows - g.rowCount + 50 } });
  if (g.columnCount && cols > g.columnCount) requests.push({ appendDimension: { sheetId: t.sheetId, dimension: 'COLUMNS', length: cols - g.columnCount + 2 } });
  if (requests.length) await api().spreadsheets.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { requests } });
}

// Values that are not plain strings / numbers / booleans are stored as JSON.
const enc = (v) => (v === null || v === undefined ? '' : typeof v === 'object' ? 'json:' + JSON.stringify(v) : v);
const dec = (v) => (typeof v === 'string' && v.startsWith('json:') ? (() => { try { return JSON.parse(v.slice(5)); } catch { return v; } })() : v);

// ---------- read ----------
// People and permissions (app_users tab)
export async function readUsers() {
  const list = await sheetList();
  if (!list.find((s) => s.title === PREFIX + 'users')) return [];
  const r = await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(PREFIX + 'users'), valueRenderOption: 'UNFORMATTED_VALUE' });
  const v = r.data.values || [];
  const hs = (v[0] || []).map(String);
  return v.slice(1).filter((row) => row && row[0]).map((row) => {
    const d = {};
    hs.forEach((h, i) => { if (i > 0 && h && row[i] !== undefined && row[i] !== '') d[h] = dec(row[i]); });
    return { id: String(row[0]).trim().toLowerCase(), data: d };
  });
}

// A short memory of the last read, so opening / refreshing again is instant.
// Any change made through the app clears it; "Sync now" always reads fresh.
const CACHE_MS = 30000;
let readCache = null;   // { at, data }
let writeVersion = 0, writing = Promise.resolve();   // reads wait for saves in progress
export function forgetRead() { readCache = null; }
export function cachedUsers() { return readCache && Date.now() - readCache.at < CACHE_MS ? readCache.data.collections.users || [] : null; }

export async function readAll(opts = {}) {
  await writing.catch(() => {});
  if (!opts.fresh && readCache && Date.now() - readCache.at < CACHE_MS) return JSON.parse(JSON.stringify(readCache.data));
  const v0 = writeVersion;
  let data;
  try { data = await readAllNow(false); }
  catch (e) { if (/Unable to parse range|not found/i.test(String(e && e.message))) data = await readAllNow(true); else throw e; }
  if (v0 === writeVersion) readCache = { at: Date.now(), data };   // a save happened meanwhile: don't keep this copy
  return JSON.parse(JSON.stringify(data));
}

async function readAllNow(forceMeta) {
  const list = await sheetList(forceMeta);   // tab list is remembered for a minute
  const titles = new Set(list.map((s) => s.title));
  const cols = COLLECTIONS.filter((c) => titles.has(PREFIX + c));
  const out = { accounts: { headers: [], rows: [] }, collections: {} };
  COLLECTIONS.forEach((c) => (out.collections[c] = []));
  // everything in one trip to Google: your three tabs as shown, the app_ tabs with their real types
  const own = [ACCOUNTS_TAB, WEBSITES_TAB, CARDS_TAB, DETAILS_TAB, GOOGLE_TAB].filter((t) => titles.has(t));
  const [ownR, appR] = await Promise.all([
    own.length ? api().spreadsheets.values.batchGet({ spreadsheetId: SHEET_ID, ranges: own.map(q) }) : null,
    cols.length ? api().spreadsheets.values.batchGet({ spreadsheetId: SHEET_ID, ranges: cols.map((c) => q(PREFIX + c)), valueRenderOption: 'UNFORMATTED_VALUE' }) : null,
  ]);
  const ownV = {};
  if (ownR) ownR.data.valueRanges.forEach((vr, k) => (ownV[own[k]] = vr.values || []));
  const accR = ownV[ACCOUNTS_TAB] ? { data: { values: ownV[ACCOUNTS_TAB] } } : null;
  if (accR) {
    const v = accR.data.values || [];
    out.accounts.headers = (v[0] || []).map((h) => String(h ?? '').trim());
    for (let i = 1; i < v.length; i++) {
      const r = v[i] || [];
      if (!r.some((c) => String(c ?? '').trim() !== '')) continue;
      out.accounts.rows.push({ row: i + 1, values: r.map((c) => String(c ?? '')) });
    }
  }
  // Google accounts: same layout as the Accounts tab (header row 1)
  out.gaccounts = { exists: !!ownV[GOOGLE_TAB], headers: [], rows: [] };
  if (ownV[GOOGLE_TAB]) {
    const v = ownV[GOOGLE_TAB];
    out.gaccounts.headers = (v[0] || []).map((h) => String(h ?? '').trim());
    for (let i = 1; i < v.length; i++) {
      const r = v[i] || [];
      if (!r.some((c) => String(c ?? '').trim() !== '')) continue;
      out.gaccounts.rows.push({ row: i + 1, values: r.map((c) => String(c ?? '')) });
    }
  }
  if (appR) {
    appR.data.valueRanges.forEach((vr, k) => {
      const v = vr.values || [];
      const hs = (v[0] || []).map(String);
      out.collections[cols[k]] = v.slice(1).filter((r) => r && r[0] !== undefined && r[0] !== '').map((r) => {
        const d = {};
        hs.forEach((h, i) => { if (i > 0 && h && r[i] !== undefined && r[i] !== '') d[h] = dec(r[i]); });
        return { id: String(r[0]), data: d };
      });
    });
  }
  // your Websites and Cards tabs are the one true copy; app_ tabs only add the extras
  const webV = ownV[WEBSITES_TAB] || null, cardV = ownV[CARDS_TAB] || null;
  // Account Details tab: header row 1, one row per Account ID
  {
    const dv = ownV[DETAILS_TAB];
    const hs = dv && dv[0] && dv[0].length ? dv[0].map((h) => String(h ?? '').trim()) : DETAIL_HEADERS;
    const idc = hs.findIndex((h) => h.toLowerCase() === 'account id');
    const rows = [];
    if (dv && idc >= 0) dv.slice(1).forEach((r, k) => { const id = String((r || [])[idc] ?? '').trim(); if (id) { const d = {}; hs.forEach((h, i) => { if (h && String((r || [])[i] ?? '') !== '') d[h] = String(r[i]); }); rows.push({ id, row: k + 2, data: d }); } });
    out.details = { exists: !!dv, headers: hs, rows };
  }
  const C = out.collections;
  if (webV) {
    const W = parseWebsites(webV);
    const ext = new Map(C.websites.map((d) => [d.id, d.data]));
    const tabIds = new Set(W.recs.map((r) => r.id)), tabLinks = new Set(W.recs.map((r) => ik(r.data.link)).filter((x) => x !== 'x'));
    const extra = (d) => { const o = { ...(d || {}) }; Object.keys(WEB_COLS).forEach((k) => delete o[k]); delete o._v; return o; };
    const legacy = C.websites.filter((d) => !tabIds.has(d.id) && !(d.data.link && tabLinks.has(ik(d.data.link))));
    const legacyIds = new Set(legacy.map((d) => d.id));
    C.websites = [...W.recs.map((r) => ({ id: r.id, data: { ...extra(ext.get(r.id)), ...r.data } })), ...legacy];
    C.webcreds = [...W.recs.filter((r) => r.secret).map((r) => ({ id: r.id, data: { secret: r.secret } })), ...C.webcreds.filter((d) => legacyIds.has(d.id))];
  }
  if (cardV) {
    const K = parseCards(cardV);
    const ext = new Map(C.cards.map((d) => [d.id, d.data]));
    const tabIds = new Set(K.recs.map((r) => r.id));
    const extra = (d) => { const o = { ...(d || {}) }; ['code', 'exp', 'last4'].forEach((k) => delete o[k]); return o; };
    C.cards = [...K.recs.map((r) => ({ id: r.id, data: { status: 'Issued', ...extra(ext.get(r.id)), code: r.code, exp: r.exp, ...(r.note ? { note: r.note } : {}), ...(r.number ? { last4: r.number.slice(-4) } : {}) } })), ...C.cards.filter((d) => !tabIds.has(d.id))];
    C.cardsecrets = [...K.recs.map((r) => ({ id: r.id, data: { number: r.number, cvv: r.cvv } })), ...C.cardsecrets.filter((d) => !tabIds.has(d.id))];
  }
  return out;
}

export async function readCollection(c) {
  const list = await sheetList();
  if (!list.find((s) => s.title === PREFIX + c)) return [];
  const r = await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(PREFIX + c), valueRenderOption: 'UNFORMATTED_VALUE' });
  const v = r.data.values || [];
  const hs = (v[0] || []).map(String);
  return v.slice(1).filter((row) => row && row[0] !== undefined && row[0] !== '').map((row) => {
    const d = {};
    hs.forEach((h, i) => { if (i > 0 && h && row[i] !== undefined && row[i] !== '') d[h] = dec(row[i]); });
    return { id: String(row[0]), data: d };
  });
}

export async function readRaw(tab) {
  if (!RAW_TABS.includes(tab)) throw new Error('Tab not allowed');
  const list = await sheetList();
  if (!list.find((s) => s.title === tab)) return [];
  const r = await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(tab) });
  return r.data.values || [];
}

// ---------- write ----------
// op: {c, op:'set'|'update'|'delete', id, data}            for app collections
// op: {c:'accounts', op:'update'|'append'|'delete', row, match:{id, alias}, data} for the Accounts tab
export async function applyBatch(ops, who) {
  forgetRead(); writeVersion++;
  let done; const p = new Promise((r) => (done = r)); const prev = writing; writing = prev.then(() => p);
  try { return await applyBatchNow(ops, who); } finally { writeVersion++; forgetRead(); done(); }
}

async function applyBatchNow(ops, who) {
  const res = ops.map(() => ({ ok: true }));
  const byColl = {};
  ops.forEach((o, i) => { (byColl[o.c] = byColl[o.c] || []).push([o, i]); });
  const log = [];
  const idMap = {};   // ids given in the browser -> ids derived from the tab rows
  const titles = new Set((await sheetList(true)).map((t) => t.title));
  if (byColl.accounts) await writeAccounts(byColl.accounts, res, log);
  if (byColl.gaccounts) await writeAccounts(byColl.gaccounts, res, log, GOOGLE_TAB, 'google accounts');
  if (byColl.details) await writeDetails(byColl.details, res, log, who);
  if (byColl.websites || byColl.webcreds) {
    if (titles.has(WEBSITES_TAB)) await writeWebsites(byColl.websites || [], byColl.webcreds || [], res, log, idMap);
    else { if (byColl.websites) await writeCollection('websites', byColl.websites, res, log); if (byColl.webcreds) await writeCollection('webcreds', byColl.webcreds, res, log); }
  }
  if (byColl.cards || byColl.cardsecrets) {
    if (titles.has(CARDS_TAB)) await writeCards(byColl.cards || [], byColl.cardsecrets || [], res, log, idMap);
    else { if (byColl.cards) await writeCollection('cards', byColl.cards, res, log); if (byColl.cardsecrets) await writeCollection('cardsecrets', byColl.cardsecrets, res, log); }
  }
  for (const c of Object.keys(byColl)) {
    if (['accounts', 'gaccounts', 'websites', 'webcreds', 'cards', 'cardsecrets', 'details'].includes(c)) continue;
    if (COLLECTIONS.includes(c)) await writeCollection(c, byColl[c], res, log);
    else byColl[c].forEach(([, i]) => (res[i] = { ok: false, error: 'Unknown collection' }));
  }
  if (log.length) {
    try {
      await ensureTab(LOG_TAB);
      const now = new Date().toISOString();
      await api().spreadsheets.values.append({
        spreadsheetId: SHEET_ID, range: q(LOG_TAB) + '!A1', valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS',
        requestBody: { values: log.slice(0, 500).map((l) => [now, who || '', ...l]) },
      });
    } catch (e) { /* the log is best effort */ }
  }
  return res;
}

async function writeCollection(c, list, res, log) {
  const title = PREFIX + c;
  await ensureTab(title);
  const r = await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(title), valueRenderOption: 'UNFORMATTED_VALUE' });
  const v = r.data.values || [];
  const oldLen = v.length;
  const hs = (v[0] && v[0].length ? v[0] : ['id']).map(String);
  if (hs[0] !== 'id') hs[0] = 'id';
  const docs = new Map();
  v.slice(1).forEach((row) => {
    if (!row || row[0] === undefined || row[0] === '') return;
    const d = {};
    hs.forEach((h, i) => { if (i > 0 && h && row[i] !== undefined && row[i] !== '') d[h] = row[i]; });
    docs.set(String(row[0]), d);
  });
  const rowOf = new Map();
  v.slice(1).forEach((row, k) => { if (row && row[0] !== undefined && row[0] !== '') rowOf.set(String(row[0]), k + 2); });
  const touched = new Set(), deleted = new Set();
  for (const [o, i] of list) {
    const id = String(o.id || '');
    if (!id) { res[i] = { ok: false, error: 'Missing id' }; continue; }
    if (o.op === 'delete') { docs.delete(id); deleted.add(id); touched.delete(id); log.push(['delete', c, id, '']); continue; }
    const data = {};
    Object.entries(o.data || {}).forEach(([k, val]) => { if (k !== 'id') data[k] = enc(val); });
    if (o.op === 'set') docs.set(id, data);
    else docs.set(id, { ...(docs.get(id) || {}), ...data });
    touched.add(id); deleted.delete(id);
    log.push([o.op, c, id, Object.keys(o.data || {}).join(', ').slice(0, 300)]);
  }
  // Only the rows that changed are written, so two people saving different records
  // at the same moment never overwrite each other.
  const hs0 = hs.length;
  touched.forEach((id) => Object.keys(docs.get(id) || {}).forEach((k) => { if (!hs.includes(k)) hs.push(k); }));
  const line = (id) => hs.map((h, i) => (i === 0 ? id : (docs.get(id) || {})[h] === undefined ? '' : docs.get(id)[h]));
  const last = colName(hs.length - 1);
  const data = [], fresh = [];
  if (!v.length || hs.length !== hs0) data.push({ range: `${q(title)}!A1:${last}1`, values: [hs] });
  touched.forEach((id) => { const r0 = rowOf.get(id); if (r0) data.push({ range: `${q(title)}!A${r0}:${last}${r0}`, values: [line(id)] }); else fresh.push(line(id)); });
  deleted.forEach((id) => { const r0 = rowOf.get(id); if (r0) data.push({ range: `${q(title)}!A${r0}:${last}${r0}`, values: [hs.map(() => '')] }); });
  await ensureGrid(title, Math.max(oldLen, 1) + fresh.length, hs.length);
  for (let k = 0; k < data.length; k += 400) await api().spreadsheets.values.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { valueInputOption: 'RAW', data: data.slice(k, k + 400) } });
  if (fresh.length) await api().spreadsheets.values.append({ spreadsheetId: SHEET_ID, range: q(title) + '!A1', valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS', requestBody: { values: fresh } });
}

// Field names used by the dashboard that have another name in the sheet.
const SAME = [['ante_pod_owner', 'pod_owner', 'pod owner'], ['geo'], ['status geo', 'license status geo']];
function headerIndex(hs, field) {
  const f = low(field);
  let i = hs.findIndex((h) => low(h) === f);
  if (i >= 0) return i;
  const g = SAME.find((x) => x.includes(f));
  if (g) i = hs.findIndex((h) => g.includes(low(h)));
  return i;
}
const NEVER = new Set(['n', '_k', '_row', 'id']);

async function writeAccounts(list, res, log, TAB = ACCOUNTS_TAB, LBL = 'accounts') {
  const tab = await ensureTab(TAB);
  const r = await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(TAB) });
  const v = r.data.values || [];
  const hs = (v[0] || []).map((h) => String(h ?? '').trim());
  const idCol = headerIndex(hs, 'Account ID');
  const alCol = headerIndex(hs, 'Account Alias');
  if (idCol < 0) { list.forEach(([, i]) => (res[i] = { ok: false, error: 'No "Account ID" column in the ' + TAB + ' tab' })); return; }
  const cell = (row, c) => String(((v[row - 1] || [])[c]) ?? '').trim();
  // new accounts go right after the last row with an Account ID
  // (rows below may only hold checkbox defaults like FALSE, which are written over)
  let lastRow = 1;
  for (let k = v.length; k > 1; k--) { if (String(((v[k - 1] || [])[idCol]) ?? '').trim() !== '') { lastRow = k; break; } }
  const blankish = (k) => (v[k - 1] || []).every((x) => /^(|true|false)$/i.test(String(x ?? '').trim()));
  while (lastRow + 1 <= v.length && !blankish(lastRow + 1)) lastRow++;
  // formulas: worked out before anything changes
  let fx = null;
  try { const fg = await formulaGrid(TAB); fx = protectedInfo(v.map((r) => [...(r || [])]), fg, 2); } catch (e) { fx = null; }
  const deleted = new Set();
  const find = (o) => {
    const id = low(o.match && o.match.id), al = low(o.match && o.match.alias);
    const ok = (row) => row > 1 && !deleted.has(row) && low(cell(row, idCol)) === id && (alCol < 0 || low(cell(row, alCol)) === al);
    if (o.row && ok(o.row)) return o.row;
    for (let row = 2; row <= v.length; row++) if (ok(row)) return row;
    // alias may have changed in the sheet meanwhile: accept a unique ID match
    const m = [];
    for (let row = 2; row <= v.length; row++) if (!deleted.has(row) && low(cell(row, idCol)) === id) m.push(row);
    return m.length === 1 ? m[0] : null;
  };
  const colFor = (field, value) => {
    let i = headerIndex(hs, field);
    if (i < 0 && String(value ?? '') !== '') { hs.push(field); i = hs.length - 1; headerAdded = true; }
    return i;
  };
  let headerAdded = false;
  const cells = []; // {row, col, value}
  const delRows = [];
  for (const [o, i] of list) {
    if (o.op === 'append') {
      const row = ++lastRow;
      const vals = {};
      Object.entries(o.data || {}).forEach(([f, val]) => { if (NEVER.has(f) || String(val ?? '') === '') return; const c = colFor(f, val); if (c < 0) return; if (vals[c] === undefined || String(vals[c]) === '') vals[c] = val; });
      Object.entries(vals).forEach(([c, val]) => cells.push({ row, col: +c, value: val }));
      v[row - 1] = []; Object.entries(vals).forEach(([c, val]) => (v[row - 1][c] = String(val ?? '')));
      res[i] = { ok: true, row };
      log.push(['add', LBL, String(o.data && o.data['Account ID'] || ''), 'row ' + row]);
      continue;
    }
    const row = find(o);
    if (!row) { res[i] = { ok: false, error: 'Account row not found in the sheet' }; continue; }
    if (o.op === 'delete') { deleted.add(row); delRows.push(row); log.push(['delete', LBL, String(o.match && o.match.id || ''), 'row ' + row]); continue; }
    const changed = [];
    Object.entries(o.data || {}).forEach(([f, val]) => {
      if (NEVER.has(f)) return;
      const c = colFor(f, val);
      if (c < 0) return;
      if (String(cell(row, c)) === String(val ?? '')) return;
      cells.push({ row, col: c, value: val ?? '' });
      (v[row - 1] = v[row - 1] || [])[c] = String(val ?? '');
      changed.push(f);
    });
    res[i] = { ok: true, row };
    if (changed.length) log.push(['update', LBL, String(o.match && o.match.id || ''), 'row ' + row + ': ' + changed.join(', ').slice(0, 300)]);
  }
  if (fx) {
    const skipped = new Set();
    for (let k = cells.length - 1; k >= 0; k--) { const x = cells[k]; if (fx.spill.has(x.col) || fx.isF(x.row, x.col)) { skipped.add(hs[x.col]); cells.splice(k, 1); } }
    if (skipped.size) log.push(['skip', LBL, '', 'formula columns kept: ' + [...skipped].join(', ')]);
  }
  const data = cells.map((x) => ({ range: `${q(TAB)}!${colName(x.col)}${x.row}`, values: [[x.value]] }));
  if (headerAdded) data.push({ range: `${q(TAB)}!A1`, values: [hs] });
  if (data.length) {
    await ensureGrid(TAB, Math.max(lastRow, ...cells.map((x) => x.row)), hs.length);
    for (let k = 0; k < data.length; k += 500) {
      await api().spreadsheets.values.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { valueInputOption: 'USER_ENTERED', data: data.slice(k, k + 500) } });
    }
  }
  if (delRows.length) {
    const requests = delRows.sort((a, b) => b - a).map((row) => ({ deleteDimension: { range: { sheetId: tab.sheetId, dimension: 'ROWS', startIndex: row - 1, endIndex: row } } }));
    await api().spreadsheets.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { requests } });
  }
}


// Formulas in your tabs are never overwritten.
// A cell holding a formula is skipped; a column filled by one formula (like =ARRAYFORMULA in row 2) is skipped completely.
async function formulaGrid(title) {
  const r = await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(title), valueRenderOption: 'FORMULA' });
  return r.data.values || [];
}
function protectedInfo(shown, formulas, fromRow) {
  const isF = (row, col) => { const x = (formulas[row - 1] || [])[col]; return typeof x === 'string' && x.startsWith('='); };
  const spillCols = new Set();
  for (let r = fromRow; r <= shown.length; r++) {
    (shown[r - 1] || []).forEach((val, c) => {
      const f = (formulas[r - 1] || [])[c];
      if (String(val ?? '').trim() !== '' && (f === undefined || f === '')) spillCols.add(c);   // value without a cell of its own: filled by a formula above
    });
  }
  return { isF, spill: spillCols };
}

// ---------- your Websites tab ----------
async function writeCells(title, cells, formulas) {
  const raw = cells.map((x) => ({ range: `${q(title)}!${colName(x.col)}${x.row}`, values: [[x.value ?? '']] }));
  const fx = (formulas || []).map((x) => ({ range: `${q(title)}!${colName(x.col)}${x.row}`, values: [[x.value]] }));
  for (let k = 0; k < raw.length; k += 500) await api().spreadsheets.values.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { valueInputOption: 'RAW', data: raw.slice(k, k + 500) } });
  if (fx.length) await api().spreadsheets.values.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { valueInputOption: 'USER_ENTERED', data: fx } });
}
async function deleteRows(title, rows) {
  if (!rows.length) return;
  const t = (await sheetList(true)).find((s) => s.title === title);
  const requests = [...new Set(rows)].sort((a, b) => b - a).map((row) => ({ deleteDimension: { range: { sheetId: t.sheetId, dimension: 'ROWS', startIndex: row - 1, endIndex: row } } }));
  await api().spreadsheets.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { requests } });
}
const lastFilled = (v) => { for (let k = v.length; k > 0; k--) if ((v[k - 1] || []).some((c) => String(c ?? '').trim() !== '')) return k; return 0; };
const nextId = (seen, base) => { seen[base] = (seen[base] || 0) + 1; return seen[base] > 1 ? base + '-' + seen[base] : base; };

async function accountInfo() {
  const r = await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(ACCOUNTS_TAB) });
  const v = r.data.values || [];
  const hs = (v[0] || []).map((h) => String(h ?? '').trim().toLowerCase());
  const ci = (n) => hs.indexOf(n);
  const m = new Map();
  v.slice(1).forEach((row) => { const id = String(row[ci('account id')] ?? '').trim().toLowerCase(); if (id && !m.has(id)) m.set(id, { alias: row[ci('account alias')] || '', status: row[ci('account status')] || '', detailed: row[ci('detailed status')] || '' }); });
  return m;
}

async function writeWebsites(wsOps, wcOps, res, log, idMap) {
  const title = WEBSITES_TAB;
  const v = (await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(title) })).data.values || [];
  const W = parseWebsites(v);
  const fg = await formulaGrid(title).catch(() => []);
  const isF = (row, col) => { const x = (fg[row - 1] || [])[col]; return typeof x === 'string' && x.startsWith('='); };
  const copyF = [];   // new rows: copy the formulas of the row above (#, alias, status, shutdown action …)
  const overOk = new Set();   // new-row cells where a stray formula may be replaced
  if (!W.headerRow || W.cols.link === undefined) {
    // no recognisable header: keep everything in app_ tabs
    await writeCollection('websites', wsOps, res, log); await writeCollection('webcreds', wcOps, res, log); return;
  }
  const byId = new Map(W.recs.map((r) => [r.id, r]));
  const byLink = new Map(); W.recs.forEach((r) => { const k = ik(r.data.link); if (k !== 'x' && !byLink.has(k)) byLink.set(k, r); });
  const seen = { ...W.seen };
  const cells = [], formulas = [], dels = [], appWeb = [], appCred = [];
  let last = Math.max(lastFilled(v), W.headerRow), acc = null;
  const put = (row, f, val) => { if (W.cols[f] !== undefined) cells.push({ row, col: W.cols[f], value: val }); };
  const extras = (d) => { const o = {}; Object.entries(d || {}).forEach(([k, val]) => { if (!(k in WEB_COLS) && k !== '_v') o[k] = val; }); return o; };
  const lastData = W.recs.length ? Math.max(...W.recs.map((r) => r.row)) : W.headerRow;
  last = Math.max(lastData, W.headerRow);
  for (const [o, i] of wsOps) {
    const id0 = String(o.id), id = idMap[id0] || id0, d = o.data || {};
    let rec = byId.get(id) || (d.link && byLink.get(ik(d.link)));
    if (o.op === 'delete') {
      // Rows with the same link get ids by position (w-x, w-x-2 …), and those shift once one is deleted.
      // The browser sends what it deleted (link, account, note, and how many copies of that link it saw),
      // so exactly that row goes, and a repeated delete never removes the copy that is left.
      if (d.link !== undefined) {
        const same = W.recs.filter((r) => byId.has(r.id) && ik(r.data.link) === ik(d.link));
        const fits = (r) => low(r.data.acc) === low(d.acc) && low(r.data.note) === low(d.note);
        if (d.dup && same.length < d.dup) rec = null;   // already deleted before (a second click / a repeated request)
        else rec = same.find((r) => r.id === id && fits(r)) || same.find(fits) || same.find((r) => r.id === id) || null;
        if (!rec) { log.push(['delete', 'websites', d.link, 'already gone — nothing deleted']); continue; }
      }
      if (rec) { dels.push(rec.row); byId.delete(rec.id); }
      appWeb.push([{ op: 'delete', id: rec ? rec.id : id }, -1]); appCred.push([{ op: 'delete', id: rec ? rec.id : id }, -1]);
      log.push(['delete', 'websites', rec ? rec.data.link : id, rec ? 'row ' + rec.row : '']);
      continue;
    }
    if (!rec && o.op === 'set' && (d.link || d.acc)) {
      // a new website: add a row to your Websites tab
      const row = ++last;
      const tmpl = row - 1 > W.headerRow ? row - 1 : null;   // the row above, to copy its formulas
      const fcols = new Set();
      if (tmpl) (fg[tmpl - 1] || []).forEach((x, c) => { if (typeof x === 'string' && x.startsWith('=')) { fcols.add(c); if (!isF(row, c)) copyF.push({ from: tmpl, to: row, col: c }); } });
      // A formula already sitting in this empty row is only kept when the row above (a real website) has one in the
      // same column too (#, alias …). A stray formula in a column your rows fill by hand (link, GEO …) is written over.
      const own = (f) => { const c = W.cols[f]; if (c !== undefined && !fcols.has(c) && isF(row, c)) overOk.add(row + ':' + c); };
      ['acc', 'link', 'geo', 'vendor', 'by', 'note', 'comment', 'action'].forEach((f) => { if (d[f] && !fcols.has(W.cols[f])) { own(f); put(row, f, d[f]); } });
      // no formula for alias / status in this tab: fill them in from the Accounts tab
      if (d.acc && ['alias', 'status', 'detailed'].some((f) => W.cols[f] !== undefined && !fcols.has(W.cols[f]) && !isF(row, W.cols[f]))) {
        if (!acc) acc = await accountInfo();
        const a = acc.get(String(d.acc).trim().toLowerCase());
        if (a) ['alias', 'status', 'detailed'].forEach((f) => { if (W.cols[f] !== undefined && !fcols.has(W.cols[f]) && !isF(row, W.cols[f])) put(row, f, a[f]); });
      }
      if (W.cols.num !== undefined && !fcols.has(W.cols.num) && !isF(row, W.cols.num)) put(row, 'num', String(W.recs.length + 1));
      const nid = nextId(seen, 'w-' + ik(d.link || 'nolink-' + d.acc));
      rec = { id: nid, row, data: { ...d } };
      byId.set(nid, rec); if (d.link) byLink.set(ik(d.link), rec);
      if (nid !== id0) { idMap[id0] = nid; res[i] = { ok: true, newId: nid }; }
      const ex = extras(d);
      appWeb.push([{ op: 'set', id: nid, data: ex }, -1]);
      if (nid !== id0) appWeb.push([{ op: 'delete', id: id0 }, -1]);
      log.push(['add', 'websites', d.link || d.acc, 'row ' + row]);
      continue;
    }
    if (!rec) { appWeb.push([o, i]); continue; }   // an older dashboard-only website without a link
    const changed = [];
    Object.keys(WEB_COLS).forEach((f) => { if (f === 'secret' || !(f in d)) return; if (String(rec.data[f] ?? '') !== String(d[f] ?? '')) { put(rec.row, f, d[f]); changed.push(f); rec.data[f] = d[f]; } });
    let nid = rec.id;
    if ('link' in d && ik(d.link) !== ik(rec.id.replace(/^w-/, '').replace(/-\d+$/, ''))) nid = 'w-' + ik(d.link || 'nolink-' + (d.acc || rec.data.acc));
    if (nid !== id0) { idMap[id0] = nid; res[i] = { ok: true, newId: nid }; }
    const ex = extras(d);
    appWeb.push([{ op: o.op === 'set' ? 'set' : 'update', id: nid, data: ex }, -1]);
    if (nid !== rec.id) appWeb.push([{ op: 'delete', id: rec.id }, -1]);
    if (id0 !== nid && id0 !== rec.id) appWeb.push([{ op: 'delete', id: id0 }, -1]);
    if (changed.length) log.push(['update', 'websites', rec.data.link, 'row ' + rec.row + ': ' + changed.join(', ')]);
  }
  for (const [o, i] of wcOps) {
    const id0 = String(o.id), id = idMap[id0] || id0, rec = byId.get(id);
    // clearing the password of a website that is being deleted: the row goes anyway, never touch another row
    if (o.op === 'delete' && (o.data || {}).link !== undefined) { if (!rec || ik(rec.data.link) !== ik(o.data.link) || wsOps.some(([w]) => w.op === 'delete' && String(w.id) === id0)) continue; }
    if (!rec || W.cols.secret === undefined) { appCred.push([o, i]); continue; }
    const val = o.op === 'delete' ? '' : String((o.data || {}).secret ?? '');
    put(rec.row, 'secret', val);
    if (id !== id0) res[i] = { ok: true, newId: id };
    log.push(['update', 'websites', rec.data.link, 'row ' + rec.row + ': IP / Root Password']);
  }
  const maxRow = Math.max(last, ...cells.map((x) => x.row), ...formulas.map((x) => x.row));
  await ensureGrid(title, maxRow, Math.max(...Object.values(W.cols), ...copyF.map((x) => x.col)) + 1);
  if (copyF.length) {
    const t = (await sheetList(true)).find((x) => x.title === title);
    const requests = copyF.map((x) => ({ copyPaste: { source: { sheetId: t.sheetId, startRowIndex: x.from - 1, endRowIndex: x.from, startColumnIndex: x.col, endColumnIndex: x.col + 1 }, destination: { sheetId: t.sheetId, startRowIndex: x.to - 1, endRowIndex: x.to, startColumnIndex: x.col, endColumnIndex: x.col + 1 }, pasteType: 'PASTE_FORMULA' } }));
    await api().spreadsheets.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { requests } });
  }
  // never type over a formula
  for (let k = cells.length - 1; k >= 0; k--) if ((isF(cells[k].row, cells[k].col) && !overOk.has(cells[k].row + ':' + cells[k].col)) || copyF.some((x) => x.to === cells[k].row && x.col === cells[k].col)) cells.splice(k, 1);
  await writeCells(title, cells, formulas);
  await deleteRows(title, dels);
  const guard = new Proxy(res, { set: (t, k, val) => { if (+k >= 0) t[k] = val; return true; } });
  if (appWeb.length) await writeCollection('websites', appWeb.map(([op, i]) => [{ ...op, c: 'websites' }, i]), guard, []);
  if (appCred.length) await writeCollection('webcreds', appCred.map(([op, i]) => [{ ...op, c: 'webcreds' }, i]), guard, []);
}

// ---------- your Cards tab (A = Account ID, B = number, C = expiry, D = CVV) ----------
async function writeCards(cOps, sOps, res, log, idMap) {
  const title = CARDS_TAB;
  const v = (await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(title) })).data.values || [];
  const K = parseCards(v);
  const byId = new Map(K.recs.map((r) => [r.id, r]));
  const seen = { ...K.seen };
  const appCards = new Map((await readCollection('cards')).map((d) => [d.id, d.data]));
  const cells = [], dels = [], appC = [], appS = [];
  let last = K.recs.length ? Math.max(...K.recs.map((r) => r.row)) : lastFilled(v);
  const COL = { code: 0, number: 1, exp: 2, cvv: 3, note: 4 };
  const put = (row, f, val) => cells.push({ row, col: COL[f], value: val ?? '' });
  const extras = (d) => { const o = {}; Object.entries(d || {}).forEach(([k, val]) => { if (!CARD_TAB_FIELDS.has(k) && !CARD_DERIVED.has(k)) o[k] = val; }); return o; };
  const pending = new Map();   // dashboard-only cards touched in this batch
  for (const [o, i] of cOps) {
    const id0 = String(o.id), id = idMap[id0] || id0, d = o.data || {}, rec = byId.get(id);
    if (o.op === 'delete') {
      if (rec) { dels.push(rec.row); byId.delete(id); log.push(['delete', 'cards', rec.code, 'row ' + rec.row]); }
      appC.push([{ op: 'delete', id }, -1]); appS.push([{ op: 'delete', id }, -1]);
      continue;
    }
    if (!rec) { appC.push([o, i]); pending.set(id, { ...(o.op === 'set' ? {} : appCards.get(id) || {}), ...d }); continue; }
    const changed = [];
    ['code', 'exp', 'note'].forEach((f) => { if (f in d && String(rec[f] ?? '') !== String(d[f] ?? '')) { put(rec.row, f, d[f]); rec[f] = d[f]; changed.push(f); } });
    appC.push([{ op: o.op === 'set' ? 'set' : 'update', id, data: extras(d) }, -1]);
    if (id !== id0) res[i] = { ok: true, newId: id };
    if (changed.length) log.push(['update', 'cards', rec.code, 'row ' + rec.row + ': ' + changed.join(', ')]);
  }
  for (const [o, i] of sOps) {
    const id0 = String(o.id), id = idMap[id0] || id0, d = o.data || {};
    const rec = byId.get(id);
    if (o.op === 'delete') { if (!rec) appS.push([o, i]); continue; }
    if (rec) {
      if ('number' in d && String(rec.number) !== String(d.number ?? '').replace(/\s/g, '')) put(rec.row, 'number', String(d.number ?? '').replace(/\s/g, ''));
      if ('cvv' in d && String(rec.cvv) !== String(d.cvv ?? '')) put(rec.row, 'cvv', d.cvv);
      if (id !== id0) res[i] = { ok: true, newId: id };
      log.push(['update', 'cards', rec.code, 'row ' + rec.row + ': number / CVV']);
      continue;
    }
    const card = pending.get(id) || appCards.get(id) || {};
    const num = String(d.number ?? '').replace(/\s/g, '');
    if (num && card.code) {
      // the card got its number: it now gets a row in your Cards tab
      const row = ++last;
      put(row, 'code', card.code); put(row, 'number', num); put(row, 'exp', card.exp || ''); put(row, 'cvv', d.cvv || ''); if (card.note) put(row, 'note', card.note);
      const nid = nextId(seen, 'c-' + ik(card.code));
      byId.set(nid, { id: nid, row, code: card.code, number: num, exp: card.exp || '', cvv: d.cvv || '' });
      idMap[id0] = nid; if (id !== id0) idMap[id] = nid;
      res[i] = { ok: true, newId: nid };
      appC.push([{ op: 'set', id: nid, data: extras(card) }, -1], [{ op: 'delete', id }, -1]);
      appS.push([{ op: 'delete', id }, -1]);
      log.push(['add', 'cards', card.code, 'row ' + row]);
      continue;
    }
    appS.push([o, i]);
  }
  if (cells.length) { await ensureGrid(title, Math.max(last, ...cells.map((x) => x.row)), 5); await writeCells(title, cells, []); }
  await deleteRows(title, dels);
  const guard = new Proxy(res, { set: (t, k, val) => { if (+k >= 0) t[k] = val; return true; } });
  if (appC.length) await writeCollection('cards', appC.map(([op, i]) => [{ ...op, c: 'cards' }, i]), guard, []);
  if (appS.length) await writeCollection('cardsecrets', appS.map(([op, i]) => [{ ...op, c: 'cardsecrets' }, i]), guard, []);
}


// ---------- Account Details tab (one row per Account ID; columns are yours to change) ----------
async function writeDetails(list, res, log, who) {
  const title = DETAILS_TAB;
  const had = (await sheetList(true)).some((t) => t.title === title);
  await ensureTab(title);
  let v = had ? (await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(title) })).data.values || [] : [];
  if (!v.length || !(v[0] || []).length) {
    await ensureGrid(title, 2, DETAIL_HEADERS.length);
    await api().spreadsheets.values.update({ spreadsheetId: SHEET_ID, range: q(title) + '!A1', valueInputOption: 'RAW', requestBody: { values: [DETAIL_HEADERS] } });
    try {   // bold, frozen header row
      const t = (await sheetList(true)).find((x) => x.title === title);
      await api().spreadsheets.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { requests: [
        { repeatCell: { range: { sheetId: t.sheetId, startRowIndex: 0, endRowIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat.bold' } },
        { updateSheetProperties: { properties: { sheetId: t.sheetId, gridProperties: { frozenRowCount: 1 } }, fields: 'gridProperties.frozenRowCount' } },
      ] } });
    } catch (e) { /* formatting is optional */ }
    v = [DETAIL_HEADERS];
  }
  const hs = (v[0] || []).map((h) => String(h ?? '').trim());
  const idc = hs.findIndex((h) => h.toLowerCase() === 'account id');
  if (idc < 0) { list.forEach(([, i]) => (res[i] = { ok: false, error: 'The Account Details tab needs an "Account ID" column' })); return; }
  const fg = await formulaGrid(title).catch(() => []);
  const isF = (row, col) => { const x = (fg[row - 1] || [])[col]; return typeof x === 'string' && x.startsWith('='); };
  const rowOf = new Map();
  let last = 1;
  v.forEach((r, k) => { if (k === 0) return; const id = String((r || [])[idc] ?? '').trim().toLowerCase(); if (id) { if (!rowOf.has(id)) rowOf.set(id, k + 1); last = k + 1; } });
  const colOf = (h) => { const i = hs.findIndex((x) => x.toLowerCase() === String(h).trim().toLowerCase()); return i; };
  let headerAdded = false;
  const cells = [];
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
  for (const [o, i] of list) {
    const id = String(o.id || '').trim();
    if (!id) { res[i] = { ok: false, error: 'Missing Account ID' }; continue; }
    let row = rowOf.get(id.toLowerCase());
    const fresh = !row;
    if (fresh) { row = ++last; rowOf.set(id.toLowerCase(), row); cells.push({ row, col: idc, value: String((o.data || {})['Account ID'] || id).trim() }); }
    const changed = [];
    Object.entries(o.data || {}).forEach(([h, val]) => {
      if (/^account id$/i.test(h) || /^updated (at|by)$/i.test(h)) return;
      let c = colOf(h);
      if (c < 0) { if (String(val ?? '') === '') return; hs.push(h); c = hs.length - 1; headerAdded = true; }
      if (isF(row, c)) return;
      const cur = String(((v[row - 1] || [])[c]) ?? '');
      if (!fresh && cur === String(val ?? '')) return;
      if (fresh && String(val ?? '') === '') return;
      cells.push({ row, col: c, value: val ?? '' }); changed.push(h);
    });
    const ua = colOf('Updated At'), ub = colOf('Updated By');
    if (changed.length || fresh) { if (ua >= 0) cells.push({ row, col: ua, value: now }); if (ub >= 0) cells.push({ row, col: ub, value: who || '' }); }
    res[i] = { ok: true };
    if (changed.length || fresh) log.push([fresh ? 'add' : 'update', 'account details', id, (fresh ? 'row ' : 'row ') + row + (changed.length ? ': ' + changed.join(', ').slice(0, 300) : '')]);
  }
  if (!cells.length) return;
  await ensureGrid(title, Math.max(last, ...cells.map((x) => x.row)), hs.length);
  if (headerAdded) await api().spreadsheets.values.update({ spreadsheetId: SHEET_ID, range: q(title) + '!A1', valueInputOption: 'RAW', requestBody: { values: [hs] } });
  await writeCells(title, cells, []);
}
