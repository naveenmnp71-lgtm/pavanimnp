import { FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { isConfigured } from '../lib/supabase'
import { useAuth } from './AuthContext'

export default function Login() {
  const { signIn, session, isAdmin, signOut } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(await signIn(email.trim(), password))
    setBusy(false)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-5">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="card p-8">
          <h1 className="text-2xl">Admin login</h1>
          {!isConfigured && (
            <p className="mt-4 border border-red-300 bg-red-50 p-3 text-sm text-red-800">
              Database is not connected yet. Add your Supabase keys first (see README).
            </p>
          )}
          {session && !isAdmin ? (
            <div className="mt-4 text-sm">
              <p className="border border-red-300 bg-red-50 p-3 text-red-800">
                You are logged in as {session.user.email}, but this account is not an administrator.
              </p>
              <button onClick={signOut} className="btn-outline btn-sm mt-4">Log out</button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label className="label" htmlFor="a-email">Email</label>
                <input id="a-email" type="email" required autoComplete="username" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="a-pass">Password</label>
                <input id="a-pass" type="password" required autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
              <button className="btn-dark w-full" disabled={busy || !isConfigured}>{busy ? 'Signing in…' : 'Log in'}</button>
            </form>
          )}
        </div>
        <p className="mt-6 text-center text-xs text-ink/50"><Link to="/" className="underline">← Back to website</Link></p>
      </div>
    </div>
  )
}
