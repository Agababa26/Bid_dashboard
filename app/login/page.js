'use client';
import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function Login() {
  const err = useSearchParams().get('error');
  return (
    <div style={{ width: '100%', minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f4f6fb', fontFamily: '-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif' }}>
      <div style={{ background: '#fff', borderRadius: 14, padding: '32px 36px', width: 'min(380px,92vw)', boxShadow: '0 10px 40px rgba(15,23,42,.08)', textAlign: 'center' }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: '#5b5bd6', color: '#fff', display: 'grid', placeItems: 'center', margin: '0 auto 14px', fontSize: 20 }}>◆</div>
        <h1 style={{ fontSize: 19, margin: '0 0 6px' }}>Account Management Dashboard</h1>
        <p style={{ color: '#667085', fontSize: 13.5, margin: '0 0 22px' }}>Sign in with your Google account to continue.</p>
        {err && (
          <p style={{ background: '#fdecec', color: '#c0362c', borderRadius: 8, padding: '8px 10px', fontSize: 13, margin: '0 0 16px' }}>
            {err === 'AccessDenied' ? 'This Google account is not allowed. Ask the owner to add your email.' : 'Sign-in failed. Please try again.'}
          </p>
        )}
        <button onClick={() => signIn('google', { callbackUrl: '/' })} style={{ width: '100%', padding: '11px 14px', borderRadius: 9, border: '1px solid #d0d5dd', background: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
          Sign in with Google
        </button>
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense><Login /></Suspense>;
}
