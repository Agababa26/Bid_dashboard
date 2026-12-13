// The Postback report page. Signed-in people with "Postback report" access (Users & Access) only.
import { currentUser } from '../../lib/auth';
import { permsFor } from '../../lib/perms';
import { pbLevel } from '../../lib/pb/config';
import { PB_HTML } from '../../lib/pb/page';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  const u = await currentUser();
  const base = new URL(req.url);
  if (!u) return Response.redirect(new URL('/login?callbackUrl=/postbacks', base), 302);
  if (pbLevel(await permsFor(u.email)) === 'none') return Response.redirect(new URL('/', base), 302);
  return new Response(PB_HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
