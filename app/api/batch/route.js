import { NextResponse } from 'next/server';
import { currentUser } from '../../../lib/auth';
import { applyBatch, readCollection } from '../../../lib/sheets';
import { permsFor, whyNot, forgetUsers, isMine } from '../../../lib/perms';

export const dynamic = 'force-dynamic';

// One request carries many changes, so bulk edits stay within Google's write limits.
let chain = Promise.resolve();

export async function POST(req) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  const P = await permsFor(u.email);
  if (!P) return NextResponse.json({ error: 'No access. Ask an admin to add you.' }, { status: 403 });
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  const ops = Array.isArray(body && body.ops) ? body.ops.slice(0, 2000) : [];
  if (!ops.length) return NextResponse.json({ results: [] });
  // check every change against this person's permissions
  let tasks = null, wreqs = null;
  const results = [];
  for (const o of ops) {
    let w = whyNot(P, o);
    if (w === 'CHECK_OWN_TASK') {
      if (!tasks) tasks = new Map((await readCollection('tasks')).map((d) => [d.id, d.data]));
      w = isMine(P, 'tasks', tasks.get(String(o.id))) ? '' : 'You can only change your own tasks';
    }
    if (w === 'CHECK_OWN_WEBREQ') {
      if (!wreqs) wreqs = new Map((await readCollection('webreqs')).map((d) => [d.id, d.data]));
      w = isMine(P, 'webreqs', wreqs.get(String(o.id))) ? '' : 'You can only update website requests assigned to you';
    }
    results.push(w ? { ok: false, error: w, denied: true } : null);
  }
  const allowed = ops.filter((o, i) => !results[i]);
  if (allowed.length) {
    const run = chain.then(() => applyBatch(allowed, u.email));
    chain = run.catch(() => {});
    try {
      const res = await run;
      let k = 0;
      results.forEach((r, i) => { if (!r) results[i] = res[k++]; });
    } catch (e) {
      return NextResponse.json({ error: e.message || 'Could not write to the sheet' }, { status: 500 });
    }
    if (allowed.some((o) => o.c === 'users')) forgetUsers();
  }
  return NextResponse.json({ results });
}
