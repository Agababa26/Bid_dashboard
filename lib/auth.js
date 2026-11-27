import GoogleProvider from 'next-auth/providers/google';
import { getServerSession } from 'next-auth';
import { permsFor, envAdmins } from './perms';

// Who may sign in at all:
//  - ADMIN_EMAILS (always), people added on the "Users & Access" page,
//  - ALLOWED_EMAILS: "name@company.com" or "@company.com" for a whole domain.
//    People let in only by ALLOWED_EMAILS see "Ask an admin for access" until an admin adds them.
export function isAllowed(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!e) return false;
  if (envAdmins().includes(e)) return true;
  const list = String(process.env.ALLOWED_EMAILS || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
  return list.some((a) => (a.includes('@') && !a.startsWith('@') ? a === e : e.endsWith('@' + a.replace(/^@/, ''))));
}

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
  ],
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: '/login', error: '/login' },
  callbacks: {
    async signIn({ user }) { const e = user && user.email; return isAllowed(e) || !!(await permsFor(e)); },
  },
};

const devBypass = () => process.env.SHEETS_MOCK && process.env.NODE_ENV !== 'production';

// Returns the signed-in, allowed user or null.
export async function currentUser() {
  if (devBypass()) {
    // development only: pretend to be the email in the "mock_user" cookie
    const { cookies } = require('next/headers');
    const e = (cookies().get('mock_user') || {}).value || 'tester@example.com';
    return { email: e, name: e.split('@')[0] };
  }
  const s = await getServerSession(authOptions);
  const u = s && s.user;
  if (!u || !u.email) return null;
  return isAllowed(u.email) || (await permsFor(u.email)) ? { email: u.email, name: u.name || u.email } : null;
}
