'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void supabase.auth.getSession().then(({ data }) => { if (active) setReady(Boolean(data.session)); });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => { if (active && (event === 'PASSWORD_RECOVERY' || session)) setReady(true); });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setMessage('');
    if (password !== confirmPassword) { setError('Passwords do not match'); return; }
    setLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to reset password');
      setMessage(data.message); setTimeout(() => router.push('/auth/login'), 1200);
    } catch (submitError) { setError(submitError instanceof Error ? submitError.message : 'Unable to reset password'); }
    finally { setLoading(false); }
  }

  return <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12"><div className="w-full max-w-md"><form onSubmit={handleSubmit} className="card p-8" noValidate><h1 className="text-xl font-bold text-primary">Choose a new password</h1>{!ready && <p className="mt-2 text-sm text-muted-foreground">Open this page from the password reset email to continue.</p>}{message && <p className="mt-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800" role="status">{message}</p>}{error && <p className="mt-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}<div className="mt-6"><label htmlFor="password" className="label">New password</label><input id="password" type="password" autoComplete="new-password" minLength={8} className="input" value={password} onChange={(event) => setPassword(event.target.value)} required disabled={!ready} /></div><div className="mt-4"><label htmlFor="confirm-password" className="label">Confirm password</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={8} className="input" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required disabled={!ready} /></div><button type="submit" className="btn btn-primary mt-6 w-full" disabled={loading || !ready}>{loading ? 'Updating…' : 'Update password'}</button><p className="mt-5 text-center text-sm text-muted-foreground"><Link href="/auth/login" className="text-accent hover:underline">Back to sign in</Link></p></form></div></main>;
}
