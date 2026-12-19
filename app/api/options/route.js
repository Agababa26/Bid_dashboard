// Dropdown Settings: save the option list of one field.  POST { field, options: [...] }
// Allowed for admins and for people with Edit on "Dropdown Settings".
import { NextResponse } from 'next/server';
import { currentUser } from '../../../lib/auth';
import { permsFor } from '../../../lib/perms';
import { saveOptions } from '../../../lib/options';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  const P = await permsFor(u.email);
  if (!P || !(P.admin || (P.pages || {}).set === 'edit')) return NextResponse.json({ error: 'You can only view the dropdown settings' }, { status: 403 });
  let b = {};
  try { b = await req.json(); } catch (e) {}
  try { return NextResponse.json(await saveOptions(b.field, b.options, u.email)); }
  catch (e) { return NextResponse.json({ error: String(e.message || e) }, { status: 400 }); }
}
