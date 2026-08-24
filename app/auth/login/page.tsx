'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { siteConfig } from '@/config/site';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/admin';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    const { error: authError } = await createClient().auth.signInWithPassword({ email, password });
    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }
    router.push(redirect.startsWith('/') ? redirect : '/admin');
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded bg-accent text-sm font-bold text-primary-dark">{siteConfig.name.charAt(0)}</span>
            <span className="text-lg font-bold text-primary">{siteConfig.name}</span>
          </Link>
          <p className="mt-2 text-sm text-muted-foreground">Sign in to manage your agency</p>
        </div>
        <form onSubmit={handleSubmit} className="card p-8" noValidate>
          <h1 className="text-xl font-bold text-primary">Sign in</h1>
          {searchParams.get('verified') && <p className="mt-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800" role="status">Your email has been verified. You can sign in now.</p>}
          {searchParams.get('error') && <p className="mt-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{searchParams.get('error')}</p>}
          {error && <p className="mt-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}
          <div className="mt-6"><label htmlFor="email" className="label">Email</label><input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
          <div className="mt-4"><label htmlFor="password" className="label">Password</label><input id="password" type="password" autoComplete="current-password" className="input" value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
          <button type="submit" className="btn btn-primary mt-6 w-full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
          <div className="mt-5 flex items-center justify-between gap-4 text-sm"><Link href="/auth/forgot-password" className="text-accent hover:underline">Forgot password?</Link><Link href="/auth/register" className="text-accent hover:underline">Create an agency</Link></div>
        </form>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-background px-6"><p className="text-sm text-muted-foreground">Loading…</p></main>}><LoginForm /></Suspense>;
}
