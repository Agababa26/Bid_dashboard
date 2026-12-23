// Who may do what.
//
// People and their permissions are kept in the "app_users" tab (one row per email),
// edited on the dashboard's "Users & Access" page by admins.
// Emails in ADMIN_EMAILS (Vercel setting) are always admins, so you can never lock yourself out.
//
// A member's permissions:
//   pages:  { dash, rec, xfer, web, card, task, req, dir, set, imp, pb } -> 'none' | 'view' | 'edit'
//           (imp: 'none' | 'view' = export only | 'import' = import and restore too)
//   webImport: true/false  – may use "Import from Account Records" on Website Accounts
//   fields: []             – Account fields the person may change; empty = all fields

import { readUsers, cachedUsers } from './sheets';

export const PAGES = [
  { k: 'dash', n: 'Dashboard', lv: ['none', 'view', 'edit'] }, // edit = may change accounts opened from the Dashboard
  { k: 'rec', n: 'Account Records', lv: ['none', 'view', 'edit'] },
  { k: 'xfer', n: 'Monthly Transfers', lv: ['none', 'view', 'edit'] },
  { k: 'web', n: 'Website Accounts', lv: ['none', 'view', 'edit'] },
  { k: 'card', n: 'Cards', lv: ['none', 'view', 'edit'] },
  { k: 'task', n: 'Tasks', lv: ['none', 'view', 'edit'] },
  { k: 'req', n: 'Monthly Requests', lv: ['none', 'view', 'edit'] },
  { k: 'dir', n: 'Account Directory', lv: ['none', 'view', 'edit'] },
  { k: 'set', n: 'Dropdown Settings', lv: ['none', 'view', 'edit'] },
  { k: 'imp', n: 'Import / Export', lv: ['none', 'view', 'import'] },
  { k: 'pb', n: 'Postback report', lv: ['none', 'view', 'edit'] }, // view = see + sync, edit = also add costs
];

const low = (s) => String(s || '').trim().toLowerCase();
export const envAdmins = () => String(process.env.ADMIN_EMAILS || '').split(',').map(low).filter(Boolean);

let cache = { at: 0, users: null };
export function forgetUsers() { cache = { at: 0, users: null }; }
async function users() {
  if (cache.users && Date.now() - cache.at < 15000) return cache.users;
  const c = cachedUsers();
  const list = c ? c.map((u) => ({ id: String(u.id).trim().toLowerCase(), data: u.data })) : await readUsers();
  cache = { at: Date.now(), users: list };
  return list;
}

export const MEMBER_LOCKED = ['Transferred', 'Ante_POD_Owner'];

const ALL = (level) => Object.fromEntries(PAGES.map((p) => [p.k, level === 'edit' ? p.lv[p.lv.length - 1] : 'view']));

// Returns null when the person has no access at all.
export async function permsFor(email) {
  const e = low(email);
  if (!e) return null;
  let u = null;
  try { u = (await users()).find((x) => low(x.id) === e); } catch (err) { u = null; }
  const name = String((u && u.data.name) || '').trim() || e.split('@')[0];
  if (envAdmins().includes(e)) return { email: e, name, admin: true, pages: ALL('edit'), webImport: true, fields: [], deny: [], role: 'admin' };
  if (!u || u.data.disabled === true || u.data.disabled === 'TRUE') return null;
  const d = u.data;
  if (d.role === 'admin') return { email: e, name, admin: true, pages: ALL('edit'), webImport: true, fields: [], deny: [], role: 'admin' };
  const pages = {};
  const src = d.pages && typeof d.pages === 'object' ? d.pages : {};
  PAGES.forEach((p) => { pages[p.k] = p.lv.includes(src[p.k]) ? src[p.k] : 'none'; });
  // "License Status GEO" was renamed to "Status GEO" in the sheet
  const fields = Array.isArray(d.fields) ? d.fields.map(String).map((f) => (f === 'License Status GEO' ? 'Status GEO' : f)) : [];
  // Members and managers are the same, except members may not change these Account Records columns.
  const role = d.role === 'manager' ? 'manager' : 'member';
  const deny = role === 'manager' ? [] : MEMBER_LOCKED.slice();
  return { email: e, name, admin: false, role, pages, webImport: !!d.webImport && pages.web === 'edit', fields, deny };
}

// Everyone's user name (shown in the "assign to" pickers); no permissions are revealed.
export async function people() {
  let list = [];
  try { list = await users(); } catch (e) { list = []; }
  const out = new Map();
  envAdmins().forEach((e) => out.set(e, { email: e, name: e.split('@')[0] }));
  list.forEach((u) => {
    if (u.data.disabled === true || u.data.disabled === 'TRUE') { if (!envAdmins().includes(u.id)) return; }
    out.set(u.id, { email: u.id, name: String(u.data.name || '').trim() || u.id.split('@')[0] });
  });
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}

// Is this record attached to the person (by user name or email)?
const me = (P, v) => { const x = low(v); return !!x && (x === low(P.name) || x === P.email); };
export const MINE = {
  tasks: (P, d) => me(P, d.user),
  websites: (P, d) => me(P, d.assignee) || me(P, d.by),
  cards: (P, d) => me(P, d.assignee) || me(P, d.by),
  webreqs: (P, d) => me(P, d.assignee) || me(P, d.by),
};
export const isMine = (P, c, d) => !!(MINE[c] && d && MINE[c](P, d));

export async function isKnown(email) {
  return !!(await permsFor(email));
}

// ---------- reading ----------
const READ = { websites: 'web', webcreds: 'web', webreqs: 'web', cards: 'card', cardsecrets: 'card', tasks: 'task', requests: 'req', reqmeta: 'req' };
export function canRead(P, collection) {
  if (!P) return false;
  if (P.admin) return true;
  if (collection === 'users') return false;
  if (collection === 'accounts') return true; // every page is built from the accounts
  if (collection === 'details') return P.pages.rec !== 'none' || P.pages.dash === 'edit';
  const pg = READ[collection];
  return !!pg && P.pages[pg] !== 'none';
}
export function canReadTab(P, tab) {
  if (!P) return false;
  if (P.admin) return true;
  if (tab === 'Websites') return P.pages.web === 'edit';
  if (tab === 'Cards') return P.pages.card === 'edit';
  return false;
}

// ---------- writing ----------
const WEB_FIELD = (k) => /^website \d+( action)?$/i.test(k) || /shutdown/i.test(k);
const CARD_NEW_ACCOUNT = new Set(['Account ID', 'Month', 'Source']);

// Monthly Requests: open for users only in the current month, up to the 24th (your time zone).
const DEADLINE = 24;
function monthOpen(key) {
  const tz = process.env.APP_TIMEZONE || 'Asia/Baku';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const g = (t) => parts.find((p) => p.type === t).value;
  return String(key) === g('year') + '-' + g('month') && +g('day') <= DEADLINE;
}

// Returns '' when allowed, otherwise the reason.
export function whyNot(P, op) {
  if (!P) return 'No access';
  if (P.admin) return '';
  if (op.c === 'users') return 'Only admins can manage users';
  const L = (k) => P.pages[k] || 'none';
  if (op.src === 'import' && L('imp') === 'import') return '';
  const edit = (k, name) => (L(k) === 'edit' ? '' : `You can only view ${name}`);
  switch (op.c) {
    case 'websites': case 'webcreds': return edit('web', 'Website Accounts');
    case 'webreqs': {
      if (L('web') === 'edit') return '';
      // the person a request is assigned to may move its progress along from My work
      const f = Object.keys(op.data || {});
      if (op.op === 'update' && f.length && f.every((k) => ['status', 'progressAt'].includes(k))) return 'CHECK_OWN_WEBREQ';
      return 'You can only view Website Accounts';
    }
    case 'cards': case 'cardsecrets': return edit('card', 'Cards');
    case 'tasks': {
      if (L('task') === 'edit') return '';
      // people may move their own tasks along (status only); checked against the stored task in the API
      const f = Object.keys(op.data || {});
      if (op.op === 'update' && f.length && f.every((k) => ['status', 'doneAt'].includes(k))) return 'CHECK_OWN_TASK';
      return 'You can only view Tasks';
    }
    case 'details': return L('rec') === 'edit' || L('dash') === 'edit' ? '' : 'You can only view account details';
    case 'requests': {
      const e = edit('req', 'Monthly Requests');
      if (e) return e;
      return monthOpen(String(op.id || '').split('_')[0]) ? '' : 'This month is locked. Only admins can change it after the 24th.';
    }
    case 'reqmeta': {
      const e = edit('req', 'Monthly Requests');
      if (e) return e;
      // users only start the current open month; rows per month and defaults are for admins
      return op.op === 'set' && String(op.id) !== 'config' && monthOpen(op.id) && !op.data?.locked ? '' : 'Only admins can change rows per month';
    }
    case 'accounts': {
      const f = Object.keys(op.data || {}).filter((k) => k !== 'n' && k !== '_k');
      if (op.op === 'append' && L('card') === 'edit' && f.every((k) => CARD_NEW_ACCOUNT.has(k))) return '';
      if (op.op === 'update' && L('web') === 'edit' && f.length && f.every(WEB_FIELD)) return '';
      // Dashboard "Edit" may change existing accounts (opened from the Dashboard), not add or delete them
      if (!['rec', 'xfer', 'dir'].some((k) => L(k) === 'edit') && !(op.op === 'update' && L('dash') === 'edit')) return 'You can only view accounts';
      const deny = P.deny || [];
      if (op.op === 'append' || op.op === 'delete') {
        if (P.fields.length) return 'Only people who may edit all fields can add or delete accounts';
        const set = f.filter((k) => deny.includes(k) && String(op.data[k] ?? '').trim() !== '');
        return op.op === 'append' && set.length ? 'You may not set ' + set.join(', ') : '';
      }
      const bad = f.filter((k) => deny.includes(k) || (P.fields.length && !P.fields.includes(k)));
      return bad.length ? 'You may not change ' + bad.join(', ') : '';
    }
    case 'gaccounts': {
      // a card request for a new Google account adds just its Account ID and month
      if (op.op === 'append' && L('card') === 'edit' && Object.keys(op.data || {}).every((k) => ['Account ID', 'Date'].includes(k))) return '';
      // Google accounts (Google_Accounts tab): same edit rights as Account Records.
      // Members may not change Transfer Status (their Transferred column) — managers and admins can.
      // Dashboard "Edit" may change existing accounts (opened from the Dashboard), not add or delete them
      if (!['rec', 'xfer', 'dir'].some((k) => L(k) === 'edit') && !(op.op === 'update' && L('dash') === 'edit')) return 'You can only view accounts';
      const f = Object.keys(op.data || {});
      const deny = (P.deny || []).length ? ['Transfer Status'] : [];
      const bad = f.filter((k) => deny.includes(k) && !(op.op === 'append' && String(op.data[k] ?? '').trim() === ''));
      return bad.length ? 'You may not change ' + bad.join(', ') : '';
    }
    default: return 'Not allowed';
  }
}
