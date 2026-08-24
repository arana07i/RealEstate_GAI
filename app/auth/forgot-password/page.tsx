'use client';

import Link from 'next/link';
import { useState } from 'react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/auth/forgot-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to send reset email');
      setMessage(data.message);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to send reset email');
    } finally { setLoading(false); }
  }

  return <main className="flex min-h-screen items-center justify-center bg-background px-6 py-12"><div className="w-full max-w-md"><form onSubmit={handleSubmit} className="card p-8" noValidate><h1 className="text-xl font-bold text-primary">Reset your password</h1><p className="mt-2 text-sm text-muted-foreground">Enter your email and we’ll send a secure reset link.</p>{message && <p className="mt-4 rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800" role="status">{message}</p>}{error && <p className="mt-4 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}<div className="mt-6"><label htmlFor="email" className="label">Email</label><input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(event) => setEmail(event.target.value)} required /></div><button type="submit" className="btn btn-primary mt-6 w-full" disabled={loading}>{loading ? 'Sending…' : 'Send reset link'}</button><p className="mt-5 text-center text-sm text-muted-foreground"><Link href="/auth/login" className="text-accent hover:underline">Back to sign in</Link></p></form></div></main>;
}
