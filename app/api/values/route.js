import { NextResponse } from 'next/server';
import { currentUser } from '../../../lib/auth';
import { readRaw } from '../../../lib/sheets';
import { permsFor, canReadTab } from '../../../lib/perms';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  const P = await permsFor(u.email);
  const tab = new URL(req.url).searchParams.get('tab') || '';
  if (!canReadTab(P, tab)) return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  try {
    return NextResponse.json({ values: await readRaw(tab) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return NextResponse.json({ error: e.message || 'Could not read the tab' }, { status: 500 });
  }
}
