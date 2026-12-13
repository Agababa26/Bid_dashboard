// Postback report API (the page is /postbacks).
//   GET  /api/pb/report-data   postbacks, deals, costs, accounts … from the Google Sheet
//   POST /api/pb/sync          copy new postbacks from MongoDB into Raw_Postback_data
//   POST /api/pb/cost          add / replace a cost (page level "edit")
//   POST /api/pb/cpa           edit Brands_CPA (admins only)
import { NextResponse } from 'next/server';
import { currentUser } from '../../../../lib/auth';
import { permsFor } from '../../../../lib/perms';
import { api, SHEET_ID } from '../../../../lib/sheets';
import { makeSheetData } from '../../../../lib/pb/sheetdata';
import { syncPostbacks } from '../../../../lib/pb/sync';
import { postbacksCollection } from '../../../../lib/pb/mongo';
import { autoFx } from '../../../../lib/pb/fx';
import { pbCfg, pbLevel, PB_VERSION } from '../../../../lib/pb/config';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const json = (b, status = 200) => NextResponse.json(b, { status, headers: { 'Cache-Control': 'no-store' } });

async function who() {
  const u = await currentUser();
  if (!u) return { err: json({ error: 'Sign in first' }, 401) };
  const P = await permsFor(u.email);
  const lv = pbLevel(P);
  if (lv === 'none') return { err: json({ error: 'You do not have access to the Postback report. Ask an admin.' }, 403) };
  return { P: { ...P, name: P.name || u.name }, lv };
}
const data = (P) => makeSheetData({ sheets: api(), sheetId: SHEET_ID, CFG: pbCfg(P), log: () => {} });

let running = null; // two clicks at once on the same server = one sync

export async function GET(req, { params }) {
  const w = await who(); if (w.err) return w.err;
  if (params.action !== 'report-data') return json({ error: 'Not found' }, 404);
  try {
    const d = await data(w.P).reportData();
    d.fxAuto = await autoFx(d.reportCurrency || 'EUR');
    d.version = PB_VERSION;
    d.canCost = w.lv === 'edit';
    d.me = w.P.name || w.P.email;
    return json(d);
  } catch (e) { return json({ error: String((e && e.message) || e) }, 500); }
}

export async function POST(req, { params }) {
  const w = await who(); if (w.err) return w.err;
  let body = {};
  try { body = await req.json(); } catch (e) { body = {}; }
  try {
    if (params.action === 'sync') {
      if (!running) running = (async () => {
        try { return { ok: true, ...(await syncPostbacks({ collection: await postbacksCollection(), sheets: api(), sheetId: SHEET_ID, tab: pbCfg(w.P).tab, full: false })) }; }
        catch (e) { return { ok: false, error: e.message }; }
        finally { running = null; }
      })();
      return json(await running);
    }
    if (params.action === 'cost') {
      if (w.lv !== 'edit') return json({ ok: false, error: 'You can view the report but not add costs. Ask an admin for "Edit".' });
      return json(await data(w.P).saveCost(body));
    }
    if (params.action === 'cpa') {
      if (!w.P.admin) return json({ ok: false, error: 'Only admins can change Brands_CPA' });
      return json(await data(w.P).cpaEdit(body));
    }
    return json({ error: 'Not found' }, 404);
  } catch (e) { return json({ ok: false, error: String((e && e.message) || e) }); }
}
