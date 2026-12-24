// Dropdown Settings: the option lists of the table dropdowns (Vertical, Account Status, …).
// Saved in the sheet tab "app_options" (Field | Options as JSON | Updated by | Updated at).
// When a field's column in the Accounts tab has a dropdown (data validation list), that list is
// updated too, so the sheet accepts the new option.
import { api, SHEET_ID, ACCOUNTS_TAB, GOOGLE_TAB, forgetRead } from './sheets';

export const OPTIONS_TAB = 'app_options';
const q = (t) => "'" + String(t).replace(/'/g, "''") + "'";
const low = (s) => String(s ?? '').trim().toLowerCase();

async function tabs() {
  const r = await api().spreadsheets.get({ spreadsheetId: SHEET_ID, fields: 'sheets.properties(sheetId,title,gridProperties(rowCount,columnCount))' });
  return r.data.sheets.map((s) => s.properties);
}

export async function readOptions() {
  try {
    const v = (await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(OPTIONS_TAB) + '!A2:B200' })).data.values || [];
    const out = {};
    v.forEach((r) => { try { const l = JSON.parse(r[1] || '[]'); if (r[0] && Array.isArray(l)) out[String(r[0]).trim()] = l.map(String); } catch (e) {} });
    return out;
  } catch (e) { return {}; }   // no app_options tab yet: the built-in lists are used
}

// keep the dropdown in the Accounts tab in step (only if that column already has a list dropdown)
async function syncValidation(field, list, T) {
  const out = [];
  for (const tab of [ACCOUNTS_TAB, GOOGLE_TAB]) { try { out.push(await syncTab(tab, field, list, T)); } catch (e) { out.push('not updated: ' + e.message); } }
  return out.includes('sheet dropdown updated') ? 'sheet dropdown updated' : out[0];
}
async function syncTab(tab, field, list, T) {
  const acc = T.find((t) => t.title === tab);
  if (!acc) return 'no ' + tab + ' tab';
  const h = (await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(tab) + '!1:1' })).data.values || [[]];
  const col = (h[0] || []).findIndex((x) => low(x) === low(field));
  if (col < 0) return 'no column';
  const r = await api().spreadsheets.get({ spreadsheetId: SHEET_ID, ranges: [q(tab) + '!' + colA(col) + '2'], includeGridData: true, fields: 'sheets.data.rowData.values.dataValidation' });
  const dv = (((((r.data.sheets || [])[0] || {}).data || [])[0] || {}).rowData || [])[0];
  const rule = dv && dv.values && dv.values[0] && dv.values[0].dataValidation;
  if (!rule || !rule.condition || rule.condition.type !== 'ONE_OF_LIST') return 'no dropdown in the sheet';
  // keep values that are already in the sheet's list but not in ours, so existing cells stay valid
  const old = (rule.condition.values || []).map((x) => x.userEnteredValue);
  const merged = [...list, ...old.filter((o) => !list.some((x) => low(x) === low(o)))];
  await api().spreadsheets.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { requests: [{ setDataValidation: {
    range: { sheetId: acc.sheetId, startRowIndex: 1, endRowIndex: acc.gridProperties.rowCount, startColumnIndex: col, endColumnIndex: col + 1 },
    rule: { condition: { type: 'ONE_OF_LIST', values: merged.map((x) => ({ userEnteredValue: x })) }, strict: rule.strict !== false, showCustomUi: rule.showCustomUi !== false },
  } }] } });
  return 'sheet dropdown updated';
}
const colA = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

export async function saveOptions(field, list, who) {
  field = String(field || '').trim();
  if (!field || field.length > 60) throw new Error('Unknown field');
  const seen = new Set();
  list = (Array.isArray(list) ? list : []).map((x) => String(x ?? '').replace(/\s+/g, ' ').trim()).filter((x) => x && x.length <= 80 && !seen.has(low(x)) && seen.add(low(x)));
  if (!list.length) throw new Error('Keep at least one option');
  if (list.length > 200) throw new Error('Too many options');
  if (list.some((x) => /^[=+\-@]/.test(x))) throw new Error('An option cannot start with = + - or @');
  const T = await tabs();
  if (!T.some((t) => t.title === OPTIONS_TAB)) await api().spreadsheets.batchUpdate({ spreadsheetId: SHEET_ID, requestBody: { requests: [{ addSheet: { properties: { title: OPTIONS_TAB } } }] } });
  const v = (await api().spreadsheets.values.get({ spreadsheetId: SHEET_ID, range: q(OPTIONS_TAB) + '!A1:D200' }).catch(() => ({ data: {} }))).data.values || [];
  const rows = v.length ? v : [['Field', 'Options', 'Updated by', 'Updated at']];
  let i = rows.findIndex((r, k) => k > 0 && low(r[0]) === low(field));
  if (i < 0) { rows.push([]); i = rows.length - 1; }
  rows[i] = [field, JSON.stringify(list), who || '', new Date().toISOString().slice(0, 16).replace('T', ' ')];
  await api().spreadsheets.values.update({ spreadsheetId: SHEET_ID, range: q(OPTIONS_TAB) + '!A1', valueInputOption: 'RAW', requestBody: { values: rows } });
  let sheet = '';
  try { sheet = await syncValidation(field, list, T); } catch (e) { sheet = 'sheet dropdown not updated: ' + e.message; }
  forgetRead();
  return { ok: true, field, options: list, sheet };
}
