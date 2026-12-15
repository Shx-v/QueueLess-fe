import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { auth } from '../../api/client'
import { Button, Card } from '../../components/ui'
import { useAuth } from '../../stores/auth'
import { GoogleButton } from './GoogleButton'
import { inputClass, safeNext } from './shared'

/** AUTH-01 sign-up. New accounts are visitors; staff and admins are invited. */
export function Register() {
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const status = useAuth((s) => s.status)
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (status === 'signedIn') return <Navigate to={next} replace />
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value })

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold">Create an account</h1>
      <p className="mt-1 text-sm text-slate-600">
        See your tokens on any device and skip typing your details each time.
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
              await auth.register(form)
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
            <span className="text-sm font-medium text-slate-700">Name</span>
            <input required autoComplete="name" value={form.name} onChange={set('name')} className={inputClass} />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Email</span>
            <input required type="email" autoComplete="email" value={form.email} onChange={set('email')} className={inputClass} />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Password</span>
            <input required type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={set('password')} className={inputClass} />
            <span className="mt-1 block text-xs text-slate-500">At least 8 characters</span>
          </label>
          {error && <p className="text-sm text-red-700">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? 'Creating account…' : 'Create account'}
          </Button>
        </form>
      </Card>
      <p className="mt-4 text-center text-sm text-slate-600">
        Already have one? <Link to={`/login?next=${encodeURIComponent(next)}`} className="text-brand-700 underline">Sign in</Link>
      </p>
    </div>
  )
}
