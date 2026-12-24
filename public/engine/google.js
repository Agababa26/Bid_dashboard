// Bing / Google switch for Dashboard and Account Records.
// Bing = everything that was there before (Accounts tab).
// Google = the "Google_Accounts" tab: one plain table (Account Records) and a short overview (Dashboard).
(function () {
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  let SRC = LS('acc_src') === 'google' ? 'google' : 'bing';
  const GF = { q: '', st: 'all', ow: 'all', tr: 'all', geo: 'all', dt: 'all', vt: 'all' };
  let G = { headers: [], rows: [] }, NEW = null, sortC = null, sortD = 1;
  const DD_COLS = ['date', 'vertical', 'geo', 'transfer status', 'owner', 'status'];
  const low = (x) => String(x ?? '').trim().toLowerCase();
  const curView = () => { const n = document.querySelector('.nav.on'); return n && n.dataset.v; };
  const canEdit = () => { const P = PERM(); return P.admin || ['rec', 'xfer', 'dir'].some((k) => PL(k) === 'edit'); };
  const locked = (h) => { const P = PERM(); return !P.admin && Array.isArray(P.deny) && P.deny.length > 0 && low(h) === 'transfer status'; };
  const H = () => G.headers.filter(Boolean);
  const col = (name) => G.headers.findIndex((h) => low(h) === low(name));
  const val = (r, name) => { const i = col(name); return i < 0 ? '' : String(r.values[i] ?? '').trim(); };

  function load() {
    const g = window.__GA || { headers: [], rows: [] };
    G = { exists: g.exists, headers: (g.headers || []).slice(), rows: (g.rows || []).map((r) => ({ row: r.row, values: (r.values || []).slice() })) };
  }

  // ---------- the switch next to the page title ----------
  function sw() {
    let w = document.getElementById('srcsw');
    if (!w) {
      w = document.createElement('div'); w.id = 'srcsw'; w.className = 'segt srcsw';
      w.innerHTML = '<button data-s="bing"><span class="srcdot b"></span>Bing</button><button data-s="google"><span class="srcdot g"></span>Google</button>';
      w.querySelectorAll('button').forEach((b) => (b.onclick = () => { SRC = b.dataset.s; LS('acc_src', SRC); apply(); }));
      document.getElementById('title').after(w);
    }
    w.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.s === SRC));
    return w;
  }

  function apply() {
    const v = curView(), on = v === 'rec' || v === 'dash', g = on && SRC === 'google';
    sw().style.display = on ? '' : 'none';
    document.body.classList.toggle('gsrc', g);
    // Bing parts
    const dash = document.getElementById('v-dash'), rec = document.getElementById('v-rec');
    [...dash.children].forEach((c) => { if (c.id !== 'g-dash') c.style.display = g && v === 'dash' ? 'none' : ''; });
    [...rec.children].forEach((c) => { if (c.id !== 'g-rec') c.style.display = g && v === 'rec' ? 'none' : ''; });
    const tr = document.getElementById('trsw'); if (tr && g) tr.style.display = 'none';
    ['mlbl', 'mdd', 'mbadge'].forEach((id) => { const e = document.getElementById(id); if (e && g) e.style.display = 'none'; });
    if (!g && on) ['mlbl', 'mdd', 'mbadge'].forEach((id) => { const e = document.getElementById(id); if (e) e.style.display = ''; });
    if (!g && on && typeof window.__renderTrSw0 === 'function') window.__renderTrSw0();
    // Google parts
    let gd = document.getElementById('g-dash'), gr = document.getElementById('g-rec');
    if (!gd) { gd = document.createElement('div'); gd.id = 'g-dash'; dash.append(gd); }
    if (!gr) { gr = document.createElement('div'); gr.id = 'g-rec'; rec.append(gr); }
    gd.style.display = g && v === 'dash' ? '' : 'none';
    gr.style.display = g && v === 'rec' ? '' : 'none';
    if (g) { document.getElementById('sub').textContent = v === 'dash' ? 'Google accounts overview, from the Google_Accounts tab.' : 'Google accounts, from the Google_Accounts tab.'; }
    else if (on && typeof T !== 'undefined' && T[v]) document.getElementById('sub').textContent = T[v][1];
    if (g && v === 'rec') renderRec();
    if (g && v === 'dash') renderDash();
  }

  // ---------- saving ----------
  async function send(ops) {
    flash('Saving…', 0);
    try { LS('dash_lastWrite', String(Date.now())); } catch (e) {}
    try {
      const r = await fetch('/api/batch', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ops }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Could not save');
      const bad = (j.results || []).find((x) => x && !x.ok);
      if (bad) { flash('Not saved', 0); toast(bad.error || 'Not saved'); return null; }
      flash('● Saved', 1);
      return j.results;
    } catch (e) { flash('Not saved', 0); toast(e.message || 'Could not save'); return null; }
  }
  function syncGA() { window.__GA = { exists: G.exists, headers: G.headers.slice(), rows: G.rows.map((r) => ({ row: r.row, values: r.values.slice() })) }; }

  async function setCell(r, h, v) {
    v = String(v ?? '').trim(); if (v === EMPTY) v = '';
    const i = col(h);
    if (r === NEW) {
      r.values[i] = v;
      if (!val(r, 'Account ID')) { if (low(h) !== 'account id') toast('Type the Account ID first'); renderRec(); return; }
      const data = {}; H().forEach((hh) => { const x = val(r, hh); if (x) data[hh] = x; });
      if (!data.Owner && col('Owner') >= 0 && MEU().name) { data.Owner = MEU().name; r.values[col('Owner')] = MEU().name; }
      NEW = null;
      const res = await send([{ c: 'gaccounts', op: 'append', data }]);
      if (res) { r.row = res[0].row; G.rows.push(r); syncGA(); toast('Account added'); }
      renderRec(); return;
    }
    const old = String(r.values[i] ?? '').trim();
    if (old === v) return;
    const match = { id: val(r, 'Account ID'), alias: val(r, 'Account Alias') };
    r.values[i] = v; syncGA(); renderRec();
    const res = await send([{ c: 'gaccounts', op: 'update', row: r.row, match, data: { [h]: v } }]);
    if (!res) { r.values[i] = old; syncGA(); renderRec(); }
  }
  function delRow(r) {
    askDel('Delete this Google account?', (val(r, 'Account ID') || 'This row') + ' will be removed from the Google_Accounts tab.', async () => {
      const res = await send([{ c: 'gaccounts', op: 'delete', row: r.row, match: { id: val(r, 'Account ID'), alias: val(r, 'Account Alias') } }]);
      if (!res) return;
      G.rows = G.rows.filter((x) => x !== r); G.rows.forEach((x) => { if (x.row > r.row) x.row--; }); syncGA(); renderRec(); toast('Deleted');
    });
  }

  // ---------- Account Records · Google ----------
  // Vertical offers the same list as Bing (Dropdown Settings) plus anything already in the column
  const gRow = (r) => ({ _google: true, 'Account ID': val(r, 'Account ID'), 'Account Alias': val(r, 'Account Alias'), Vertical: val(r, 'Vertical'), GEO: val(r, 'Geo'),
    'Account Status': val(r, 'Status'), 'Transfer Status': val(r, 'Transfer Status'), Owner: val(r, 'Owner'), Ante_POD_Owner: val(r, 'Ante_POD_Owner'), Month: val(r, 'Date') });
  const opts = (h) => { const used = [...new Set(G.rows.map((r) => val(r, h)).filter(Boolean))].sort((a, b) => a.localeCompare(b)); return low(h) === 'vertical' && typeof OPT !== 'undefined' ? [...new Set([...(OPT.Vertical || []), ...used])] : used; };
  const FIL = [['vt', 'Vertical', 'All verticals'], ['st', 'Status', 'All statuses'], ['tr', 'Transfer Status', 'All transfer'], ['ow', 'Owner', 'All owners'], ['geo', 'Geo', 'All GEOs'], ['dt', 'Date', 'All months']];
  function list() {
    let L = G.rows.filter((r) => FIL.every(([k, h]) => GF[k] === 'all' || (GF[k] === '—' ? !val(r, h) : val(r, h) === GF[k])));
    if (GF.q) { const re = QR(GF.q); L = L.filter((r) => r.values.join(' ').toLowerCase().match(re)); }
    if (sortC) L = L.slice().sort((a, b) => sortD * val(a, sortC).localeCompare(val(b, sortC), undefined, { numeric: true }));
    return L;
  }
  const pill = (h, v) => {
    const k = low(h);
    if (k === 'status') return v === 'Active' ? 'ok' : v === 'Suspended' ? 'no' : v ? 'wa' : 'mu';
    if (k === 'transfer status') return v === 'Transferred' ? 'ok' : v ? 'mu' : 'mu';
    return '';
  };
  function renderRec() {
    const w = document.getElementById('g-rec'); if (!w || w.style.display === 'none') return;
    if (!w.dataset.built) {
      w.dataset.built = '1';
      w.innerHTML = '<div class="card"><div class="chead"><h2><span class="srcdot g"></span>Google accounts</h2><div class="tools"><button class="btn p" id="gadd">+ Add account</button><input class="in" id="gq" placeholder="Search accounts — a, b, c…" style="width:200px"><span id="gfil" style="display:contents"></span><button class="btn" id="gclr">Clear</button></div></div><div class="tw"><table class="clean gtab"><thead><tr id="ghr"></tr></thead><tbody id="gtb"></tbody></table></div><div class="foot"><span id="gcnt"></span><span></span></div></div>';
      const q = w.querySelector('#gq'); q.oninput = () => { GF.q = q.value; renderRec(); };
      w.querySelector('#gclr').onclick = () => { Object.keys(GF).forEach((k) => (GF[k] = k === 'q' ? '' : 'all')); q.value = ''; sortC = null; renderRec(); };
      w.querySelector('#gadd').onclick = () => { if (!canEdit()) return toast('You can only view accounts'); NEW = { row: null, values: [] }; renderRec(); setTimeout(() => { const i = w.querySelector('tr.gnew input'); if (i) i.focus(); }, 30); };
    }
    w.querySelector('#gadd').style.display = canEdit() ? '' : 'none';
    if (!G.exists) { w.querySelector('#gtb').innerHTML = '<tr><td style="padding:30px;color:var(--mu)">No "Google_Accounts" tab found in the Google Sheet.</td></tr>'; return; }
    // filters
    const fw = w.querySelector('#gfil'); fw.innerHTML = '';
    FIL.forEach(([k, h, all]) => { if (col(h) < 0) return; const o = opts(h); const b = dd([all, ...o, ...(G.rows.some((r) => !val(r, h)) ? ['—'] : [])], GF[k] === 'all' ? all : GF[k] === '—' ? 'Not set' : GF[k], (x) => { GF[k] = x === all ? 'all' : x; renderRec(); }); b.style.minWidth = '118px'; if (GF[k] !== 'all') b.classList.add('fon'); fw.append(b); });
    // header
    const hr = w.querySelector('#ghr'); hr.innerHTML = '';
    H().forEach((h) => { const th = document.createElement('th'); th.innerHTML = esc(h) + ' <span class="ar">' + (sortC === h ? (sortD > 0 ? '↑' : '↓') : '⇅') + '</span>'; th.style.cursor = 'pointer'; th.onclick = () => { if (sortC === h) sortD = -sortD; else { sortC = h; sortD = 1; } renderRec(); }; hr.append(th); });
    if (canEdit()) hr.append(document.createElement('th'));
    // rows
    const tb = w.querySelector('#gtb'); tb.innerHTML = '';
    const L = list(), ed = canEdit();
    const rowsToDraw = NEW ? [NEW, ...L] : L;
    rowsToDraw.forEach((r) => {
      const tr = document.createElement('tr'); if (r === NEW) tr.className = 'gnew';
      H().forEach((h) => {
        const td = document.createElement('td'), v = val(r, h), k = low(h);
        if (!ed || (locked(h) && r !== NEW)) {
          td.innerHTML = (locked(h) && ed ? '<span class="lockc" title="Members cannot change ' + esc(h) + '. Ask a manager or admin.">🔒 ' : '<span class="' + (pill(h, v) ? 'pl ' + pill(h, v) : '') + '">') + esc(v || '—') + '</span>';
          if (k === 'account id' && v && window.detBtnFor) td.append(window.detBtnFor(gRow(r)));
        } else if (DD_COLS.includes(k)) {
          const b = dd([EMPTY, ...opts(h)], v || 'Select…', (x) => setCell(r, h, x), 'c' + (pill(h, v) ? ' gp-' + pill(h, v) : ''), (q) => 'Use “' + q + '”');
          td.append(b);
        } else {
          const i = document.createElement('input'); i.className = 'in ed'; i.value = v; i.placeholder = k === 'account id' ? 'Account ID' : k === 'website' ? 'https://…' : 'Add ' + k;
          if (k === 'account id') i.style.fontWeight = '700';
          if (k === 'website') i.style.width = '230px';
          i.onchange = () => setCell(r, h, i.value); i.onkeydown = (e) => { if (e.key === 'Enter') i.blur(); if (e.key === 'Escape' && r === NEW) { NEW = null; renderRec(); } };
          td.append(i);
          if (k === 'account id' && r !== NEW && v && window.detBtnFor) { td.style.whiteSpace = 'nowrap'; i.style.width = '150px'; td.append(window.detBtnFor(gRow(r))); }
          if (k === 'website' && v) { const a = document.createElement('a'); a.href = /^https?:/i.test(v) ? v : 'https://' + v; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '↗'; a.className = 'glink'; a.title = 'Open website'; td.append(a); }
        }
        tr.append(td);
      });
      if (ed) { const td = document.createElement('td'); const b = document.createElement('button'); b.className = 'btn gdel'; b.textContent = r === NEW ? '✕' : '🗑'; b.title = r === NEW ? 'Cancel' : 'Delete row'; b.onclick = () => { if (r === NEW) { NEW = null; renderRec(); } else delRow(r); }; td.append(b); tr.append(td); }
      tb.append(tr);
    });
    if (!rowsToDraw.length) tb.innerHTML = '<tr><td colspan="' + (H().length + 1) + '" style="text-align:center;color:var(--mu);padding:30px">No accounts match your filters.</td></tr>';
    qMissShow(w.querySelector('#gcnt'), GF.q ? qMiss(GF.q, G.rows.map((r) => r.values.join(' '))) : [], 'Showing ' + L.length + ' of ' + G.rows.length + ' Google accounts');
  }

  // ---------- Dashboard · Google ----------
  function renderDash() {
    const w = document.getElementById('g-dash'); if (!w || w.style.display === 'none') return;
    if (!G.exists) { w.innerHTML = '<div class="card cb" style="color:var(--mu)">No "Google_Accounts" tab found in the Google Sheet.</div>'; return; }
    const R = G.rows, n = (f) => R.filter(f).length;
    const st = (r) => val(r, 'Status'), tf = (r) => val(r, 'Transfer Status');
    const go = (k, v) => { Object.keys(GF).forEach((x) => (GF[x] = x === 'q' ? '' : 'all')); if (k) GF[k] = v; const q = document.getElementById('gq'); if (q) q.value = ''; document.querySelector('.nav[data-v="rec"]').click(); };
    const card = (l, v, ic, bg, fg, k, x) => '<button class="card sc gsc" data-k="' + (k || '') + '" data-v="' + esc(x || '') + '"><div><span class="lbl">' + l + '</span><b>' + v + '</b></div><div class="ic" style="background:' + bg + ';color:' + fg + '">' + ic + '</div></button>';
    const other = n((r) => st(r) && st(r) !== 'Active' && st(r) !== 'Suspended');
    let h = '<div class="gcards">' + card('Google accounts', R.length, '◆', 'var(--prs)', 'var(--pr)')
      + card('Active', n((r) => st(r) === 'Active'), '✓', 'var(--oks)', 'var(--ok)', 'st', 'Active')
      + card('Suspended', n((r) => st(r) === 'Suspended'), '⏸', 'var(--nos)', 'var(--no)', 'st', 'Suspended')
      + card('Other status', other, '?', 'var(--was)', 'var(--wa)', 'st', 'TBC')
      + card('Transferred', n((r) => tf(r) === 'Transferred'), '⇄', 'var(--oks)', 'var(--ok)', 'tr', 'Transferred')
      + card('Not transferred', n((r) => tf(r) && tf(r) !== 'Transferred'), '○', 'var(--hov)', 'var(--mu)', 'tr', 'Not Transferred') + '</div>';
    const bars = (title, hd, k) => {
      if (col(hd) < 0) return '';
      const c = {}; R.forEach((r) => { const x = val(r, hd) || '—'; c[x] = (c[x] || 0) + 1; });
      const L = Object.entries(c).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...L.map((x) => x[1]));
      return '<div class="card cb"><h2>' + title + '</h2>' + L.map(([x, m]) => '<button class="bar gbar" data-k="' + k + '" data-v="' + esc(x) + '"><span title="' + esc(x) + '">' + esc(x === '—' ? 'Not set' : x) + '</span><div class="bt"><i style="width:' + Math.round(m / mx * 100) + '%"></i></div><b>' + m + '</b></button>').join('') + '</div>';
    };
    h += '<div class="gg">' + bars('By owner', 'Owner', 'ow') + bars('By status', 'Status', 'st') + bars('By GEO', 'Geo', 'geo') + bars('By month', 'Date', 'dt') + '</div>';
    w.innerHTML = h;
    w.querySelectorAll('.gsc,.gbar').forEach((b) => (b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; if (!k) return go(); if (k === 'st' && v === 'TBC') { go(); return; } go(k, v === '—' ? '—' : v); }));
  }

  // ---------- wiring ----------
  window.__gaRender = () => { load(); if (SRC === 'google') { renderRec(); renderDash(); } };
  // the Bing summary bar redraws itself; keep it hidden while Google is on
  if (typeof renderTrSw === 'function') {
    const r0 = renderTrSw; window.__renderTrSw0 = r0;
    // eslint-disable-next-line no-global-assign
    renderTrSw = function () { r0(); if (SRC === 'google') { const v = curView(); if (v === 'rec' || v === 'dash') { const t = document.getElementById('trsw'); if (t) t.style.display = 'none'; } } };
  }
  document.querySelectorAll('.nav').forEach((b) => b.addEventListener('click', () => setTimeout(apply, 5)));
  load(); apply();
})();
