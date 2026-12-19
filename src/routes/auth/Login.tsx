import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { auth } from '../../api/client'
import { Button, Card } from '../../components/ui'
import { DEMO } from '../../config'
import { useAuth } from '../../stores/auth'
import { GoogleButton } from './GoogleButton'
import { inputClass, safeNext } from './shared'

/** Seeded accounts (the API's seed.ts); shown only in demo builds (src/config.ts) */
const DEMO_ACCOUNTS = [
  { email: 'asha@citycare.test', label: 'Staff · City Care' },
  { email: 'admin@citycare.test', label: 'Org admin · City Care' },
  { email: 'admin@sunrise.test', label: 'Org admin · Sunrise Bank' },
  { email: 'platform@queueless.test', label: 'Platform admin' },
]

export function Login() {
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const status = useAuth((s) => s.status)
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Set by the API when Google sign-in fails and sends the browser back here
  const [error, setError] = useState<string | null>(params.get('error'))
  const [pending, setPending] = useState(false)

  if (status === 'signedIn') return <Navigate to={next} replace />

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-slate-600">
        Visitors don't need an account to take a token. <Link to="/register" className="text-brand-700 underline">Create one</Link> to see your tokens on any device.
      </p>
      <Card className="mt-6 p-6">
        <GoogleButton next={next} />
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault()
            setPending(true)
            setError(null)
            try {
              await auth.login(email, password)
              qc.clear()
              navigate(next, { replace: true })
            } catch (err) {
              setError((err as Error).message)
            } finally {
              setPending(false)
            }
          }}
        >
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Email</span>
            <input required type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Password</span>
            <input required type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
          </label>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </Card>

      {DEMO && (
      <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Demo accounts</p>
        <p className="mt-1 text-xs text-slate-500">Click to fill the email. The password is the API's DEMO_PASSWORD.</p>
        <ul className="mt-3 space-y-1">
          {DEMO_ACCOUNTS.map((a) => (
            <li key={a.email}>
              <button type="button" className="text-left text-sm hover:underline" onClick={() => setEmail(a.email)}>
                <span className="font-mono text-slate-800">{a.email}</span>
                <span className="ml-2 text-slate-500">{a.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      )}
    </div>
  )
}
