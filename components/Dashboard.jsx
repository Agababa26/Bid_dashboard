'use client';
import { useEffect, useRef } from 'react';
import { MARKUP } from '../lib/markup';

// Loads a classic script once and resolves when it has run.
function loadScript(src) {
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = ok;
    s.onerror = () => no(new Error('Could not load ' + src));
    document.body.appendChild(s);
  });
}

export default function Dashboard({ cfg }) {
  const started = useRef(false);

  useEffect(() => {
    if (started.current || window.__dashStarted) return;
    started.current = window.__dashStarted = true;
    window.__CFG = cfg;
    const v = cfg.v || Date.now().toString(36);
    // start reading the sheet right away, while the page code is still loading
    let recent = 0; try { recent = +localStorage.getItem('dash_lastWrite') || 0; } catch (e) {}
    window.__firstData = fetch('/api/data' + (Date.now() - recent < 60000 ? '?fresh=1' : ''), { cache: 'no-store' });
    // 1) Google Sheet data layer, 2) the dashboard screens.
    loadScript('/engine/sheet-db.js?v=' + v)
      .then(() => loadScript('/engine/dashboard.js?v=' + v))
      .then(() => loadScript('/engine/google.js?v=' + v))
      .then(() => {
        const me = document.querySelector('.me');
        if (me && cfg.user) {
          const n = (cfg.perms && cfg.perms.name) || cfg.user.name || cfg.user.email;
          const ini = n.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join('');
          me.innerHTML = '';
          const av = document.createElement('div'); av.className = 'av'; av.textContent = ini;
          const sp = document.createElement('span');
          sp.append(n, document.createElement('br'));
          const a = document.createElement('a'); a.href = '/api/auth/signout'; a.textContent = 'Sign out'; a.style.color = 'inherit';
          sp.append(a);
          sp.title = cfg.user.email;
          me.append(av, sp);
        }
      })
      .catch((e) => alert(e.message));
  }, [cfg]);

  return <div style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
