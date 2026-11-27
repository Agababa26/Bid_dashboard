// Development only: an in-memory imitation of the Google Sheets API, used when
// SHEETS_MOCK is set and NODE_ENV is not "production". Data is kept in a JSON file
// (SHEETS_MOCK path) so it survives restarts.
const fs = require('fs');

function colIdx(s) { let n = 0; for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; }
function parseRange(r) {
  const m = String(r).match(/^(?:'((?:[^']|'')+)'|([^!]+))(?:!([A-Z]+)?(\d+)?(?::([A-Z]+)?(\d+)?)?)?$/);
  if (!m) throw new Error('Bad range ' + r);
  const title = (m[1] || m[2]).replace(/''/g, "'");
  return { title, c1: m[3] ? colIdx(m[3]) : 0, r1: m[4] ? +m[4] - 1 : 0, c2: m[5] ? colIdx(m[5]) : null, r2: m[6] ? +m[6] - 1 : null };
}

const wait = () => new Promise((r) => setTimeout(r, +(process.env.MOCK_DELAY_MS || 0)));
let calls = 0; exports.calls = () => calls;
exports.mockSheets = function () {
  const file = process.env.SHEETS_MOCK;
  const load = () => JSON.parse(fs.readFileSync(file, 'utf8'));
  const save = (d) => fs.writeFileSync(file, JSON.stringify(d));
  // a cell is a plain value, or {f: formula, v: shown value}; {f: '', v} is a cell filled by a formula above
  const shown = (c) => (c && typeof c === 'object' ? c.v : c);
  const fmt = (v) => { v = shown(v); return v === true ? 'TRUE' : v === false ? 'FALSE' : v === null || v === undefined ? '' : String(v); };
  const trim = (rows) => { rows = rows.map((r) => { r = [...(r || [])]; while (r.length && (r[r.length - 1] === '' || r[r.length - 1] == null)) r.pop(); return r; }); while (rows.length && !rows[rows.length - 1].length) rows.pop(); return rows; };
  const get = (d, range, render) => {
    const p = parseRange(range); const sh = d.sheets[p.title]; if (!sh) throw new Error('Unable to parse range: ' + range);
    const v = trim(sh.values.map((r) => (r || []).map((c) => (render === 'FORMULA' ? (c && typeof c === 'object' ? c.f : c ?? '') : render === 'UNFORMATTED_VALUE' ? (shown(c) ?? '') : fmt(c)))));
    return { range, values: v.length ? v : undefined };
  };
  const put = (d, range, values) => {
    const p = parseRange(range); const sh = d.sheets[p.title]; if (!sh) throw new Error('No sheet ' + p.title);
    values.forEach((row, i) => row.forEach((val, j) => {
      const r = p.r1 + i, c = p.c1 + j;
      if (r >= sh.rows || c >= sh.cols) throw new Error(`Range ${range} exceeds grid limits. Max rows: ${sh.rows}, max columns: ${sh.cols}`);
      sh.values[r] = sh.values[r] || [];
      sh.values[r][c] = val;
    }));
  };
  return {
    spreadsheets: {
      async get() { calls++; await wait();
        const d = load();
        return { data: { properties: { title: d.title }, sheets: Object.entries(d.sheets).map(([title, s]) => ({ properties: { sheetId: s.id, title, gridProperties: { rowCount: s.rows, columnCount: s.cols } } })) } };
      },
      async batchUpdate({ requestBody }) { calls++; await wait();
        const d = load();
        for (const rq of requestBody.requests) {
          if (rq.addSheet) { const t = rq.addSheet.properties.title; d.sheets[t] = { id: Object.keys(d.sheets).length + 100, rows: 1000, cols: 26, values: [] }; }
          if (rq.appendDimension) { const s = Object.values(d.sheets).find((x) => x.id === rq.appendDimension.sheetId); if (rq.appendDimension.dimension === 'ROWS') s.rows += rq.appendDimension.length; else s.cols += rq.appendDimension.length; }
          if (rq.copyPaste) {
            const a = rq.copyPaste.source, b = rq.copyPaste.destination; const sh = Object.values(d.sheets).find((x) => x.id === a.sheetId);
            const src = (sh.values[a.startRowIndex] || [])[a.startColumnIndex]; const f = src && typeof src === 'object' ? src.f : String(src || '');
            const shift = b.startRowIndex - a.startRowIndex;
            const nf = f.replace(/(\$?)([A-Z]{1,2})(\$?)(\d+)/g, (m, d1, col, d2, row) => (d2 ? m : d1 + col + d2 + (+row + shift)));
            (sh.values[b.startRowIndex] = sh.values[b.startRowIndex] || [])[b.startColumnIndex] = { f: nf, v: '' };
          }
          if (rq.deleteDimension) { const g = rq.deleteDimension.range; const s = Object.values(d.sheets).find((x) => x.id === g.sheetId); s.values.splice(g.startIndex, g.endIndex - g.startIndex); s.rows -= g.endIndex - g.startIndex; }
        }
        save(d); return { data: {} };
      },
      values: {
        async get({ range, valueRenderOption }) { calls++; await wait(); return { data: get(load(), range, valueRenderOption) }; },
        async batchGet({ ranges, valueRenderOption }) { calls++; await wait(); const d = load(); return { data: { valueRanges: ranges.map((r) => get(d, r, valueRenderOption)) } }; },
        async update({ range, requestBody }) { calls++; await wait(); const d = load(); put(d, range, requestBody.values); save(d); return { data: {} }; },
        async batchUpdate({ requestBody }) { calls++; await wait(); const d = load(); requestBody.data.forEach((x) => put(d, x.range, x.values)); save(d); return { data: {} }; },
        async clear({ range }) { calls++; await wait(); const d = load(); const p = parseRange(range); const sh = d.sheets[p.title]; for (let r = p.r1; r <= (p.r2 ?? sh.values.length); r++) if (sh.values[r]) for (let c = p.c1; c <= (p.c2 ?? 200); c++) sh.values[r][c] = ''; save(d); return { data: {} }; },
        async append({ range, requestBody }) { calls++; await wait(); const d = load(); const p = parseRange(range); const sh = d.sheets[p.title]; const n = trim(sh.values).length; requestBody.values.forEach((row, i) => { sh.values[n + i] = row; }); sh.rows = Math.max(sh.rows, n + requestBody.values.length); save(d); return { data: {} }; },
      },
    },
  };
};
