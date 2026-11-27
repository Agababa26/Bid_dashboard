import { withAuth } from 'next-auth/middleware';

// Every page needs a signed-in user. API routes check the allowed list themselves.
export default withAuth({
  pages: { signIn: '/login' },
  callbacks: {
    // /check opens without sign-in only on your own computer (npm run dev), never on Vercel
    authorized: ({ token, req }) => !!token || (process.env.NODE_ENV !== 'production' && (!!process.env.SHEETS_MOCK || req.nextUrl.pathname === '/check')),
  },
});

export const config = {
  matcher: ['/((?!api|login|_next/static|_next/image|favicon.ico|engine).*)'],
};
