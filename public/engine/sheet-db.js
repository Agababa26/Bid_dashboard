// Browser side of the Google Sheet data layer.
// It gives the dashboard the small storage interface it was written for
// (collection(...).doc(...).set / update / delete and onSnapshot), and turns
// those calls into requests to this app's /api routes, which read and write
// the Google Sheet with the service account.
(function () {
  const FLUSH_MS = 350;           // group writes made within this time into one request

  const store = {};               // collection -> Map(id -> data)
  const subs = {};                // collection -> [callback]
  const errs = {};                // collection -> [error callback]
  const sig = {};                 // collection -> last JSON signature sent to callbacks
  const accMeta = new Map();      // account doc id -> {row, id, alias}
  const realId = new Map();       // id given in the browser -> id from the Websites / Cards tab row
  const pendingNew = new Map();   // new website / card ids waiting for their row
  const PAIR = { websites: 1, webcreds: 1, cards: 1, cardsecrets: 1 };
  let queue = [], flushT = null, pollT = null, loading = null, firstLoad = true, inflight = 0;

  const low = (s) => String(s ?? '').trim().toLowerCase();
  const lk = (s) => low(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // ---------- Accounts tab <-> dashboard fields ----------
  const FULL = { jan: 'January', feb: 'February', mar: 'March', apr: 'April', may: 'May', jun: 'June', jul: 'July', aug: 'August', sep: 'September', oct: 'October', nov: 'November', dec: 'December' };
  // dashboard "Nov 2026" -> sheet "November"; "No month" -> empty
  function monthOut(v) {
    v = String(v ?? '').trim();
    if (!v || v === 'No month') return '';
    const m = v.match(/^([A-Za-z]{3})[a-z]*\s+\d{4}$/);
    return m && FULL[m[1].toLowerCase()] ? FULL[m[1].toLowerCase()] : v;
  }
  function fieldOfHeader(h) {
    const k = low(h);
    try { const m = IMAP.acc(); if (m[k]) return m[k]; } catch (e) {}
    if (/^website \d+$/i.test(h)) return 'Website ' + h.split(' ')[1];
    return h;
  }
  function accountsToDocs(acc) {
    const hs = acc.headers || [];
    const fields = hs.map((h) => (h ? fieldOfHeader(h) : null));
    const seen = {};
    accMeta.clear();
    const docs = [];
    (acc.rows || []).forEach((r) => {
      const d = {};
      fields.forEach((f, i) => { if (f) { const v = String(r.values[i] ?? '').trim(); if (v !== '' || !(f in d)) d[f] = v; } });
      const id0 = d['Account ID'];
      if (!id0) return;
      if (id0.length > 40 && /\s/.test(id0)) return;            // a note written in the ID column
      try { d.Month = normMonth(d.Month); } catch (e) {}
      if (d.Transferred === 'Nope') d.Transferred = 'No';
      d.n = r.row;
      const base = 'a-' + lk(id0) + '-' + lk(d['Account Alias'] || '');
      seen[base] = (seen[base] || 0) + 1;
      const id = seen[base] > 1 ? base + '-' + seen[base] : base;
      accMeta.set(id, { row: r.row, id: id0, alias: d['Account Alias'] || '' });
      docs.push({ id, data: d });
    });
    return docs;
  }
  function accOut(data) {
    const o = {};
    Object.entries(data || {}).forEach(([k, v]) => {
      if (k === 'n' || k === '_k') return;
      o[k] = k === 'Month' ? monthOut(v) : v;
    });
    return o;
  }

  // ---------- reading ----------
  function snapshot(c) {
    const m = store[c] || new Map();
    const docs = [...m.entries()].map(([id, d]) => ({ id, data: () => ({ ...d }) }));
    return { docs, size: docs.length, empty: !docs.length };
  }
  function notify(c, force) {
    const m = store[c] || new Map();
    const s = JSON.stringify([...m.entries()]);
    if (!force && sig[c] === s) return;
    sig[c] = s;
    (subs[c] || []).forEach((cb) => { try { cb(snapshot(c)); } catch (e) { console.error(e); } });
  }
  function setStatus(ok, msg) {
    const el = document.getElementById('sv');
    if (!el || ok) return;
    el.textContent = msg; el.style.background = 'var(--nos)'; el.style.color = 'var(--no)';
  }
  // a red bar at the top that says why the sheet could not be read
  function showProblem(msg) {
    let b = document.getElementById('sheetProblem');
    if (!b) {
      b = document.createElement('div'); b.id = 'sheetProblem';
      b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;background:#fef3f2;color:#b42318;border-bottom:2px solid #f04438;padding:10px 16px;font:600 13.5px -apple-system,Segoe UI,sans-serif;display:flex;gap:12px;align-items:center';
      document.body.appendChild(b);
    }
    b.innerHTML = '';
    const t = document.createElement('span'); t.style.flex = '1';
    t.textContent = '⚠ The Google Sheet could not be read: ' + String(msg || 'unknown error').slice(0, 300);
    const a = document.createElement('a'); a.href = '/check'; a.textContent = 'Open the connection check →'; a.style.cssText = 'color:#b42318;white-space:nowrap';
    const r = document.createElement('button'); r.textContent = 'Try again'; r.style.cssText = 'border:1px solid #f04438;background:#fff;color:#b42318;border-radius:7px;padding:4px 10px;cursor:pointer;font-weight:600';
    r.onclick = () => { b.remove(); load(); };
    b.append(t, a, r);
  }

  let fresh = false;
  async function load() {
    if (loading) return loading;
    loading = (async () => {
      try {
        if (queue.length) await flush();
        let r;
        if (window.__firstData && firstLoad) { r = await window.__firstData; window.__firstData = null; }
        else r = await fetch('/api/data' + (fresh ? '?fresh=1' : ''), { cache: 'no-store' });
        fresh = false;
        if (r.status === 401 || r.status === 403) { location.href = '/'; return; }
        let j; try { j = await r.json(); } catch (x) { throw new Error('The app answered with an error page (status ' + r.status + '). Look at the terminal where npm run dev runs.'); }
        if (!r.ok) throw new Error(j.error || 'Could not read the sheet');
        { const old = document.getElementById('sheetProblem'); if (old) old.remove(); }
        if (j.people && window.__CFG) { const ch = JSON.stringify(j.people) !== JSON.stringify(window.__CFG.people || []); window.__CFG.people = j.people; if (ch && window.__applyPeople) setTimeout(window.__applyPeople, 0); }
        if (j.options) { window.__OPTS = j.options; if (window.__applyOptions) window.__applyOptions(j.options); }
        if (j.perms && window.__CFG) { const changed = JSON.stringify(j.perms) !== JSON.stringify(window.__CFG.perms); window.__CFG.perms = j.perms; if (changed && window.__applyPerms) window.__applyPerms(); }
        window.__GA = j.gaccounts || { exists: false, headers: [], rows: [] }; if (window.__gaRender) setTimeout(window.__gaRender, 0);
        store.accounts = new Map(accountsToDocs(j.accounts).map((d) => [d.id, d.data]));
        if (j.details) { if (window.__CFG) window.__CFG.detailHeaders = j.details.headers || []; store.details = new Map((j.details.rows || []).map((d) => [d.id.toLowerCase(), d.data])); }
        Object.entries(j.collections || {}).forEach(([c, list]) => { store[c] = new Map(list.map((d) => [d.id, d.data])); });
        const force = firstLoad; firstLoad = false;
        Object.keys(subs).forEach((c) => { if (!store[c]) store[c] = new Map(); notify(c, force); });
      } catch (e) {
        setStatus(false, 'Sheet not reachable');
        console.error(e);
        showProblem(e.message);
        Object.keys(errs).forEach((c) => errs[c].forEach((f) => { try { f(e); } catch (x) {} }));
      } finally { loading = null; }
    })();
    return loading;
  }
  // The sheet is read when the page opens, when you refresh it and when you press Sync now.
  function startPolling() {}
  const busyTyping = () => { const a = document.activeElement; return a && a.classList && a.classList.contains('ed'); };

  // ---------- permissions (the server checks the same rules again) ----------
  const P = () => (window.__CFG && window.__CFG.perms) || { admin: true, pages: {} };
  const WEB_FIELD = (k) => /^website \d+( action)?$/i.test(k) || /shutdown/i.test(k);
  function whyNot(op) {
    const p = P();
    if (p.admin) return '';
    if (op.c === 'users') return 'Only admins can manage users';
    const L = (k) => (p.pages && p.pages[k]) || 'none';
    if (op.src === 'import' && L('imp') === 'import') return '';
    const edit = (k, n) => (L(k) === 'edit' ? '' : 'You can only view ' + n);
    switch (op.c) {
      case 'websites': case 'webcreds': return edit('web', 'Website Accounts');
      case 'webreqs': {
        if (L('web') === 'edit') return '';
        const f = Object.keys(op.data || {});
        const r = store.webreqs && store.webreqs.get(op.id);
        const mine = (v) => { const x = String(v || '').trim().toLowerCase(); return !!x && (x === String(p.name || '').toLowerCase() || x === p.email); };
        if (op.op === 'update' && f.length && f.every((k) => ['status', 'progressAt'].includes(k)) && r && (mine(r.assignee) || mine(r.by))) return '';
        return 'You can only view Website Accounts';
      }
      case 'cards': case 'cardsecrets': return edit('card', 'Cards');
      case 'details': return L('rec') === 'edit' || L('dash') === 'edit' ? '' : 'You can only view account details';
      case 'tasks': {
        if (L('task') === 'edit') return '';
        const f = Object.keys(op.data || {});
        const t = store.tasks && store.tasks.get(op.id);
        const mine = (v) => { const x = String(v || '').trim().toLowerCase(); return !!x && (x === String(p.name || '').toLowerCase() || x === p.email); };
        if (op.op === 'update' && f.length && f.every((k) => ['status', 'doneAt'].includes(k)) && t && mine(t.user)) return '';
        return 'You can only view Tasks';
      }
      case 'requests': case 'reqmeta': {
        const e = edit('req', 'Monthly Requests');
        if (e) return e;
        const d = new Date(), key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
        const k = String(op.id || '').split('_')[0];
        if (op.c === 'reqmeta' && (op.id === 'config' || op.op !== 'set')) return 'Only admins can change rows per month';
        return k === key && d.getDate() <= 24 ? '' : 'This month is locked. Only admins can change it after the 24th.';
      }
      case 'accounts': {
        const f = Object.keys(op.data || {}).filter((k) => k !== 'n' && k !== '_k');
        if (op.op === 'append' && L('card') === 'edit' && f.every((k) => ['Account ID', 'Month', 'Source'].includes(k))) return '';
        if (op.op === 'update' && L('web') === 'edit' && f.length && f.every(WEB_FIELD)) return '';
        // Dashboard "Edit" may change existing accounts, not add or delete them (same rule as the server)
        if (!['rec', 'xfer', 'dir'].some((k) => L(k) === 'edit') && !(op.op === 'update' && L('dash') === 'edit')) return 'You can only view accounts';
        const fl = p.fields || [];
        const dn = p.deny || [];
        if (op.op === 'append' || op.op === 'delete') {
          if (fl.length) return 'Only people who may edit all fields can add or delete accounts';
          const set = f.filter((k) => dn.includes(k) && String(op.data[k] ?? '').trim() !== '');
          return op.op === 'append' && set.length ? 'You may not set ' + set.join(', ') : '';
        }
        const bad = f.filter((k) => dn.includes(k) || (fl.length && !fl.includes(k)));
        return bad.length ? 'You may not change ' + bad.join(', ') : '';
      }
      default: return 'Not allowed';
    }
  }
  let lastDeny = 0;
  function denied(c, msg) {
    if (Date.now() - lastDeny > 1500) { lastDeny = Date.now(); try { toast('🔒 ' + msg); } catch (e) {} }
    setTimeout(() => { notify(c, true); try { flash('● Saved', 1); } catch (e) {} }, 60);   // put the page back the way it was
    return Promise.reject(Object.assign(new Error(msg), { code: 'denied' }));
  }

  // ---------- writing ----------
  function enqueue(op) {
    if (PAIR[op.c] && op.id) {
      const p = pendingNew.get(op.id);
      if (p && !op._creator) return p.catch(() => {}).then(() => enqueue({ ...op, id: realId.get(op.id) || op.id }));
      if (realId.has(op.id)) op.id = realId.get(op.id);
    }
    if (window.__SRC && !op.src) op.src = window.__SRC;
    const w = whyNot(op);
    if (w) return denied(op.c, w);
    return new Promise((ok, no) => {
      queue.push({ op, ok, no });
      clearTimeout(flushT);
      flushT = setTimeout(flush, queue.length >= 300 ? 0 : FLUSH_MS);
    });
  }
  async function flush() {
    clearTimeout(flushT);
    const items = queue.splice(0, 1500);
    if (!items.length) return;
    try {
      try { localStorage.setItem('dash_lastWrite', String(Date.now())); } catch (e) {}
      inflight++;
      let r; try { r = await fetch('/api/batch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ops: items.map((x) => x.op) }) }); } finally { inflight--; }
      if (r.status === 401) { location.href = '/login'; return; }
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || 'Could not write to the sheet');
      items.forEach((x, i) => {
        const res = j.results[i] || {};
        if (res.ok) {
          if (x.op.c === 'accounts' && res.row) { const m = accMeta.get(x.op._doc); if (m) m.row = res.row; }
          if (res.newId && x.op.id) { realId.set(x.op._orig || x.op.id, res.newId); realId.set(x.op.id, res.newId); }
          x.ok();
        } else {
          if (res.denied) { try { toast('🔒 ' + res.error); } catch (e) {} setTimeout(load, 300); }
          x.no(Object.assign(new Error(res.error || 'Not saved'), { code: res.denied ? 'denied' : 'sheet' }));
        }
      });
      if (items.some((x, i) => (x.op.c === 'accounts' && x.op.op !== 'update') || (j.results[i] || {}).newId)) setTimeout(load, 900);
    } catch (e) {
      items.forEach((x) => x.no(e));
    }
    if (queue.length) flush();
  }

  function local(c, id, fn) {
    const m = (store[c] = store[c] || new Map());
    const next = fn(m.get(id));
    if (next === undefined) m.delete(id); else m.set(id, next);
    Promise.resolve().then(() => notify(c));
  }

  function docRef(c, id) {
    return {
      id,
      set(data) {
        const d = JSON.parse(JSON.stringify(data || {}));
        { const isNew = c === 'accounts' && !accMeta.get(id); const w = whyNot({ c, op: c === 'accounts' ? (isNew ? 'append' : 'update') : 'set', data: c === 'accounts' ? accOut(d) : d, src: window.__SRC }); if (w) return denied(c, w); }
        local(c, id, () => d);
        if (c === 'accounts') {
          const m = accMeta.get(id);
          if (!m) {
            accMeta.set(id, { row: null, id: d['Account ID'] || '', alias: d['Account Alias'] || '' });
            return enqueue({ c, op: 'append', _doc: id, data: accOut(d) });
          }
          const op = enqueue({ c, op: 'update', _doc: id, row: m.row, match: { id: m.id, alias: m.alias }, data: accOut(d) });
          m.id = d['Account ID'] || m.id; m.alias = d['Account Alias'] ?? m.alias;
          return op;
        }
        if ((c === 'websites' || c === 'cards') && !(store[c] && store[c].has(id)) && !realId.has(id) && !pendingNew.has(id)) {
          const pr = enqueue({ c, op: 'set', id, _orig: id, _creator: true, data: d });
          pendingNew.set(id, pr); pr.finally(() => pendingNew.delete(id)).catch(() => {});
          return pr;
        }
        return enqueue({ c, op: 'set', id, _orig: id, data: d });
      },
      update(patch) {
        const p = JSON.parse(JSON.stringify(patch || {}));
        { const w = whyNot({ c, id, op: 'update', data: c === 'accounts' ? accOut(p) : p, src: window.__SRC }); if (w) return denied(c, w); }
        local(c, id, (old) => ({ ...(old || {}), ...p }));
        if (c === 'accounts') {
          const m = accMeta.get(id) || { row: null, id: (store.accounts.get(id) || {})['Account ID'], alias: (store.accounts.get(id) || {})['Account Alias'] || '' };
          const op = enqueue({ c, op: 'update', _doc: id, row: m.row, match: { id: m.id, alias: m.alias }, data: accOut(p) });
          if ('Account ID' in p) m.id = p['Account ID'];
          if ('Account Alias' in p) m.alias = p['Account Alias'];
          accMeta.set(id, m);
          return op;
        }
        return enqueue({ c, op: 'update', id, data: p });
      },
      delete(info) {
        { const w = whyNot({ c, op: 'delete', src: window.__SRC }); if (w) return denied(c, w); }
        local(c, id, () => undefined);
        if (c === 'accounts') {
          const m = accMeta.get(id);
          if (!m) return Promise.resolve();
          accMeta.delete(id);
          return enqueue({ c, op: 'delete', _doc: id, row: m.row, match: { id: m.id, alias: m.alias } });
        }
        return enqueue(info ? { c, op: 'delete', id, data: info } : { c, op: 'delete', id });
      },
    };
  }

  // closing or refreshing the tab right after an edit: send what is still waiting
  window.addEventListener('pagehide', () => {
    if (!queue.length) return;
    const items = queue.splice(0);
    try { localStorage.setItem('dash_lastWrite', String(Date.now())); } catch (e) {}
    try { navigator.sendBeacon('/api/batch', new Blob([JSON.stringify({ ops: items.map((x) => x.op) })], { type: 'application/json' })); } catch (e) {}
  });

  const DB = {
    collection(c) {
      return {
        doc: (id) => docRef(c, String(id)),
        onSnapshot(cb, err) {
          (subs[c] = subs[c] || []).push(cb);
          if (err) (errs[c] = errs[c] || []).push(err);
          if (store[c] && !firstLoad) setTimeout(() => cb(snapshot(c)), 0);
          else load();
          startPolling();
          return () => { subs[c] = (subs[c] || []).filter((f) => f !== cb); };
        },
      };
    },
  };

  // ---------- other host features the dashboard asks for ----------
  const user = { canEdit: () => true, get name() { return (window.__CFG && window.__CFG.user && window.__CFG.user.name) || ''; } };
  const downloads = {
    async save({ filename, data, mimeType }) {
      const b = new Blob([data], { type: mimeType || 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = filename || 'export.csv';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    },
  };
  // "Google Sheets get_values" for the dashboard's tab import (Websites / Cards tabs)
  const mcp = {
    async callTool(server, tool, input) {
      if (tool !== 'get_values') throw Object.assign(new Error('Not available'), { code: 'not_in_manifest' });
      const tab = String(input.range || '').split('!')[0].replace(/^'|'$/g, '');
      const r = await fetch('/api/values?tab=' + encodeURIComponent(tab), { cache: 'no-store' });
      const j = await r.json();
      if (!r.ok) throw Object.assign(new Error(j.error || 'Could not read ' + tab), { code: 'tool_error' });
      return { payload: { values: j.values } };
    },
  };

  window.claude = {
    async use(name) {
      if (name === 'db') return DB;
      if (name === 'user') return user;
      if (name === 'downloads') return downloads;
      if (name === 'mcp') return mcp;
      return null;
    },
    // used by "Sync now" to re-read everything
    __refresh: () => { fresh = true; return load(); },
    // true while a change is waiting to be saved or is being saved
    __busy: () => queue.length > 0 || inflight > 0 || pendingNew.size > 0,
  };
})();
