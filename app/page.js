import { redirect } from 'next/navigation';
import { currentUser } from '../lib/auth';
import { SHEET_ID, sheetTitle } from '../lib/sheets';
import { permsFor, PAGES, envAdmins } from '../lib/perms';
import Dashboard from '../components/Dashboard';

export const dynamic = 'force-dynamic';
// changes when the app is rebuilt or restarted, so the browser can cache the page code until then
const BUILD = process.env.VERCEL_GIT_COMMIT_SHA ? process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 8) : Date.now().toString(36);

export default async function Page() {
  const user = await currentUser();
  if (!user) redirect('/login?error=AccessDenied');
  const perms = await permsFor(user.email);
  if (!perms) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f4f6fb', fontFamily: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif' }}>
        <div style={{ background: '#fff', borderRadius: 14, padding: '32px 36px', width: 'min(420px,92vw)', boxShadow: '0 10px 40px rgba(15,23,42,.08)', textAlign: 'center' }}>
          <div style={{ fontSize: 30, marginBottom: 10 }}>🔒</div>
          <h1 style={{ fontSize: 19, margin: '0 0 8px' }}>Ask an admin for access</h1>
          <p style={{ color: '#667085', fontSize: 14, lineHeight: 1.5, margin: '0 0 20px' }}>
            You are signed in as <b>{user.email}</b>, but you have not been given access to the dashboard yet.
            An admin can add you on the <b>Users &amp; Access</b> page.
          </p>
          <a href="/api/auth/signout" style={{ color: '#5b5bd6', fontWeight: 600, fontSize: 14 }}>Sign out</a>
        </div>
      </div>
    );
  }
  let name = 'Google Sheet';
  try { name = await sheetTitle(); } catch (e) { /* shown by the dashboard when it loads */ }
  const cfg = {
    v: BUILD,
    sheetId: SHEET_ID,
    sheetName: name,
    sheetUrl: SHEET_ID ? `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit` : '#',
    user,
    perms,
    pages: PAGES,
    envAdmins: perms.admin ? envAdmins() : [],
  };
  return <Dashboard cfg={cfg} />;
}
