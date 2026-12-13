// Reads the report data (postbacks, CPA list, costs, exchange rates, account IDs) from the Google Sheet,
// and saves costs into the "Costs" tab (one row per date + account).
import { fmtDate, curCode } from './sync';

export function makeSheetData({ sheets, sheetId, CFG, log = () => {} }) {
  // data for the report: postbacks from the sheet + the CPA list
  const num = (x) => { if (typeof x === 'number') return x; const s = String(x ?? '').replace(/[^0-9.,-]/g, ''); return +(s.includes(',') && !s.includes('.') ? s.replace(',', '.') : s.replace(/,/g, '')) || 0; };
  const serialToDate = (n) => { const d = new Date(Math.round((n - 25569) * 864e5)); return d.toISOString().slice(0, 10); };
  function normDate(x) {
    if (x === '' || x === null || x === undefined) return '';
    if (typeof x === 'number') return serialToDate(x);
    const s = String(x).trim();
    let m = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = s.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; // day first
    const d = new Date(s); return isNaN(d) ? '' : d.toISOString().slice(0, 10);
  }
  async function tabNames() {
    const r = await sheets.spreadsheets.get({ spreadsheetId: sheetId, fields: 'sheets.properties.title' });
    const names = r.data.sheets.map((x) => x.properties.title);
    // find each configured tab even if the real name differs in spaces or upper/lower case
    for (const k of ['tab', 'cpaTab', 'costTab', 'fxTab', 'accTab', 'gaccTab']) {
      const want = String(CFG[k] || '').trim().toLowerCase();
      const real = names.find((n) => n.trim().toLowerCase() === want);
      if (real) CFG[k] = real;
    }
    return new Set(names);
  }
  const nowText = () => fmtDate(new Date()).slice(0, 16);
  async function reportData() {
    const have = await tabNames();
    const extra = [CFG.costTab, CFG.fxTab, CFG.accTab, CFG.gaccTab].map((t) => (have.has(t) ? t : null));
    const tabs = await sheets.spreadsheets.values.batchGet({ spreadsheetId: sheetId, ranges: [`'${CFG.tab}'`, `'${CFG.cpaTab}'`, ...extra.filter(Boolean).map((t) => `'${t}'`)], valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' });
    const got = tabs.data.valueRanges.map((r) => r.values || []);
    const [pv, cv] = got;
    let k = 2; const [kv, fv, av, gv] = extra.map((t) => (t ? got[k++] : []));
    const hdr = (v) => (v[0] || []).map((h) => String(h).trim().toLowerCase());
    // costs: one row per date + account
    const kh = hdr(kv), kI = (n) => kh.findIndex((h) => h.startsWith(n));
    const costs = kv.slice(1).map((r, i) => ({ row: i + 2, date: normDate(r[kI('date')]), account: String(r[kI('account')] ?? '').trim(), cost: num(r[kI('cost')]), cur: String(r[kI('currency')] ?? '').trim().toUpperCase(), by: String(r[kI('updated by')] ?? ''), at: String(r[kI('updated at')] ?? '') }))
      .filter((c) => c.date && c.account);
    // exchange rates: Currency | Rate (value of 1 unit in the report currency)
    const fh = hdr(fv), fI = (n) => fh.findIndex((h) => h.startsWith(n));
    const fx = fv.slice(1).map((r) => ({ cur: String(r[fI('currency')] ?? '').trim().toUpperCase(), rate: num(r[fI('rate')]) })).filter((x) => x.cur && x.rate > 0);
    // account IDs from Account Records
    const ah = hdr(av), aI = ah.indexOf('account id');
    const accounts = aI < 0 ? [] : [...new Set(av.slice(1).map((r) => String(r[aI] ?? '').trim()).filter(Boolean))];
    // GEO of each account (used when a brand has different deals per country)
    // Country of each account, found by Account ID OR Account Alias, in "Accounts" (Bing) and "Google_Accounts".
    // "Accounts" (Bing): the country is ONLY its "Status GEO" column. "Google_Accounts": its "Geo" column.
    const accGeo = {}, accSrc = {}, accAnte = {}, accAll = new Set(accounts);
    const geoFrom = (v, src, onlyStatus) => {
      const h = hdr(v), I = (...n) => { for (const x of n) { const i = h.indexOf(x); if (i >= 0) return i; } return -1; };
      // Ante Media Buying = transferred: "Transferred" = Yes (Accounts) / "Transfer Status" = Transferred (Google_Accounts)
      const tr = src === 'Bing' ? I('transferred') : I('transfer status'), trYes = src === 'Bing' ? 'yes' : 'transferred';
      const id = I('account id'), al = I('account alias'), st = I('status geo', 'license status geo'), g = onlyStatus ? -1 : I('geo');
      if (id < 0 && al < 0) return;
      v.slice(1).forEach((r) => {
        const geo = String((st >= 0 && String(r[st] ?? '').trim()) || (g >= 0 && String(r[g] ?? '').trim()) || '').trim();
        for (const c of [id, al]) {
          if (c < 0) continue;
          const key = String(r[c] ?? '').trim().toLowerCase();
          if (!key) continue;
          accAll.add(String(r[c]).trim());
          if (!(key in accSrc)) accSrc[key] = src;
          if (geo && !accGeo[key]) accGeo[key] = geo;
          if (tr >= 0 && String(r[tr] ?? '').trim().toLowerCase() === trYes) accAnte[key] = true;
        }
      });
    };
    geoFrom(av, 'Bing', true); geoFrom(gv, 'Google', false);
    const ph = (pv[0] || []).map((h) => String(h).trim().toLowerCase());
    const at = (name) => ph.indexOf(name.toLowerCase());
    const I = { pn: at('pn'), gs: at('gs'), click: at('clickid'), tracker: at('trackername'), created: at('createdat'), brand: at('brand'), account: at('account'), id: at('_id'), fbrand: at('fixed brand name'), facc: at('correct account name') };
    const postbacks = pv.slice(1).filter((r) => r && r.length).map((r) => ({
      gs: String(r[I.gs] ?? '').trim().toLowerCase(), pn: String(r[I.pn] ?? '').trim(), click: String(r[I.click] ?? ''), tracker: String(r[I.tracker] ?? ''),
      at: String(r[I.created] ?? ''), // your fixes in "Fixed Brand Name" / "Correct Account Name" win over MongoDB's values
      brand: String((I.fbrand >= 0 && String(r[I.fbrand] ?? '').trim()) || r[I.brand] || '').trim(), account: String((I.facc >= 0 && String(r[I.facc] ?? '').trim()) || r[I.account] || '').trim(),
    }));
    const ch = (cv[0] || []).map((h) => String(h).trim().toLowerCase());
    const ci = (n) => ch.findIndex((h) => h === n || h.startsWith(n));
    const cx = (...ns) => { for (const n of ns) { const i = ch.indexOf(n); if (i >= 0) return i; } return -1; };
    const C = { brand: cx('brandname', 'brand'), action: cx('action'), cpa: cx('deal', 'cpa'), from: cx('valid from', 'validfrom'), partner: cx('partner'), cur: cx('currency'), country: cx('country', 'geo'), id: cx('_id') };
    const S = (r, k) => (C[k] < 0 ? '' : String(r[C[k]] ?? '').trim());
    const cpa = cv.slice(1).map((r, i) => [r, i + 2]).filter(([r]) => r && S(r, 'brand')).map(([r, row]) => ({
      row, brand: S(r, 'brand'), action: S(r, 'action').toLowerCase(), cpa: num(r[C.cpa]), from: normDate(r[C.from]),
      partner: S(r, 'partner'), cur: curCode(S(r, 'cur')), country: S(r, 'country'), id: S(r, 'id'),
    }));
    return { postbacks, cpa, cpaHeaders: cv[0] || [], costs, fx, accounts: [...accAll], accGeo, accSrc, accAnte, reportCurrency: CFG.reportCur || 'EUR', admin: CFG.admin !== false, hasCostTab: have.has(CFG.costTab), hasFx: have.has(CFG.fxTab) };
  }

  // save one cost: replaces the row with the same date + account, or adds a new one. Empty cost = remove.
  async function saveCost(b) {
    const date = normDate(b.date), account = String(b.account || '').trim(), cur = String(b.currency || '').trim().toUpperCase();
    const del = b.cost === '' || b.cost === null || b.cost === undefined;
    const cost = del ? '' : num(b.cost);
    if (!date || !account) throw new Error('Date and account are needed');
    if (!del && !cur) throw new Error('Pick a currency');
    const have = await tabNames();
    if (!have.has(CFG.costTab)) throw new Error(`No "${CFG.costTab}" tab in the sheet`);
    const r = await sheets.spreadsheets.values.get({ spreadsheetId: sheetId, range: `'${CFG.costTab}'`, valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' });
    const v = r.data.values || [];
    if (!v.length || !(v[0] || []).some((h) => String(h).trim())) {
      await sheets.spreadsheets.values.update({ spreadsheetId: sheetId, range: `'${CFG.costTab}'!A1:F1`, valueInputOption: 'RAW', requestBody: { values: [['Date', 'Account', 'Cost', 'Currency', 'Updated by', 'Updated at']] } });
      v[0] = ['Date', 'Account', 'Cost', 'Currency', 'Updated by', 'Updated at'];
    }
    const h = v[0].map((x) => String(x).trim().toLowerCase()), I = (n) => h.findIndex((x) => x.startsWith(n));
    const ci = { date: I('date'), account: I('account'), cost: I('cost'), cur: I('currency'), by: I('updated by'), at: I('updated at') };
    if (ci.date < 0 || ci.account < 0 || ci.cost < 0) throw new Error(`The "${CFG.costTab}" tab needs Date, Account and Cost columns`);
    const width = Math.max(h.length, 6), lastCol = String.fromCharCode(64 + width);
    const line = (old = []) => { const o = [...old]; while (o.length < width) o.push(''); o[ci.date] = date; o[ci.account] = account; o[ci.cost] = cost; if (ci.cur >= 0) o[ci.cur] = del ? '' : cur; if (ci.by >= 0) o[ci.by] = CFG.user; if (ci.at >= 0) o[ci.at] = nowText(); return o; };
    let row = -1, last = 1;
    for (let i = 1; i < v.length; i++) {
      const x = v[i] || []; if (x.some((c) => String(c ?? '').trim() !== '')) last = i + 1;
      if (row < 0 && normDate(x[ci.date]) === date && String(x[ci.account] ?? '').trim().toLowerCase() === account.toLowerCase()) row = i + 1;
    }
    if (row > 0) {
      const vals = del ? [Array(width).fill('')] : [line(v[row - 1])];
      await sheets.spreadsheets.values.update({ spreadsheetId: sheetId, range: `'${CFG.costTab}'!A${row}:${lastCol}${row}`, valueInputOption: 'RAW', requestBody: { values: vals } });
      log(`Cost ${del ? 'removed' : 'updated'}: ${date} ${account} ${del ? '' : cost + ' ' + cur}`);
      return { ok: true, action: del ? 'removed' : 'updated' };
    }
    if (del) return { ok: true, action: 'nothing to remove' };
    await sheets.spreadsheets.values.append({ spreadsheetId: sheetId, range: `'${CFG.costTab}'!A${last + 1}:${lastCol}`, valueInputOption: 'RAW', insertDataOption: 'INSERT_ROWS', requestBody: { values: [line()] } });
    log(`Cost added: ${date} ${account} ${cost} ${cur}`);
    return { ok: true, action: 'added' };
  }
  // ---- Brands_CPA edits (admins): update one cell, add a row, or clear a row ----
  // fields: partner | brand | deal | cur | country | from | action
  const CPA_COLS = { partner: ['partner'], brand: ['brandname', 'brand'], deal: ['deal', 'cpa'], cur: ['currency'], country: ['country', 'geo'], from: ['valid from', 'validfrom'], action: ['action'] };
  const CPA_LABEL = { partner: 'partner', brand: 'brandName', deal: 'deal', cur: 'Currency', country: 'Country', from: 'Valid from', action: 'Action' };
  const cpaValue = (f, v) => {
    v = String(v ?? '').trim();
    if (f === 'deal') return v === '' ? '' : num(v);
    if (f === 'cur') return curCode(v);
    if (f === 'from') return v ? normDate(v) : '';
    if (f === 'action') { const a = v.toUpperCase(); if (a && !['FTD', 'QP', 'REG'].includes(a)) throw new Error('Action must be FTD or QP'); return a; }
    return v;
  };
  async function cpaEdit(b) {
    const tab = CFG.cpaTab;
    await tabNames();
    const r = await sheets.spreadsheets.values.get({ spreadsheetId: sheetId, range: `'${CFG.cpaTab}'`, valueRenderOption: 'UNFORMATTED_VALUE', dateTimeRenderOption: 'SERIAL_NUMBER' });
    const v = r.data.values || [];
    const head = (v[0] || []).map((h) => String(h ?? '').trim());
    const col = {};
    for (const [f, names] of Object.entries(CPA_COLS)) col[f] = head.findIndex((h) => names.includes(h.toLowerCase()));
    // missing columns are added at the end of the header row
    const add = Object.keys(CPA_COLS).filter((f) => col[f] < 0);
    let width = head.length; while (width > 0 && !head[width - 1]) width--;
    if (add.length) {
      for (const f of add) col[f] = width++;
      await sheets.spreadsheets.values.batchUpdate({ spreadsheetId: sheetId, requestBody: { valueInputOption: 'RAW', data: add.map((f) => ({ range: `'${CFG.cpaTab}'!${colL(col[f])}1`, values: [[CPA_LABEL[f]]] })) } });
    }
    const sameRow = (row) => {
      const x = v[row - 1] || [];
      if (row < 2 || String(x[col.brand] ?? '').trim().toLowerCase() !== String(b.brand ?? '').trim().toLowerCase()) throw new Error('The sheet changed since you opened it — close and open Brands again');
    };
    if (b.op === 'update') {
      if (!CPA_COLS[b.field]) throw new Error('Unknown field');
      sameRow(+b.row);
      const val = cpaValue(b.field, b.value);
      await sheets.spreadsheets.values.update({ spreadsheetId: sheetId, range: `'${CFG.cpaTab}'!${colL(col[b.field])}${+b.row}`, valueInputOption: 'RAW', requestBody: { values: [[val]] } });
      log(`Brands_CPA row ${b.row}: ${CPA_LABEL[b.field]} = ${val}`);
      return { ok: true, value: val };
    }
    if (b.op === 'add') {
      const d = b.data || {};
      if (!String(d.brand || '').trim()) throw new Error('Brand is needed');
      const line = Array(width).fill('');
      for (const f of Object.keys(CPA_COLS)) line[col[f]] = cpaValue(f, d[f]);
      let last = 1; for (let i = 1; i < v.length; i++) if ((v[i] || []).some((c) => String(c ?? '').trim() !== '')) last = i + 1;
      await sheets.spreadsheets.values.update({ spreadsheetId: sheetId, range: `'${CFG.cpaTab}'!A${last + 1}:${colL(width - 1)}${last + 1}`, valueInputOption: 'RAW', requestBody: { values: [line] } });
      log(`Brands_CPA: added ${d.brand} ${d.country || ''} (row ${last + 1})`);
      return { ok: true, row: last + 1 };
    }
    // rows are never deleted from the tool (to avoid accidents) — remove a row in the Google Sheet itself if really needed
    throw new Error('Unknown operation');
  }
  const colL = (n) => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };

  return { reportData, saveCost, cpaEdit, normDate };
}
