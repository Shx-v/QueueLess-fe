import clsx from 'clsx'
import { useQueryClient } from '@tanstack/react-query'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import { api, auth } from '../api/client'
import { DEMO } from '../config'
import { useAuth, useMembership } from '../stores/auth'
import { useSession } from '../stores/session'
import { useStreamStatus } from '../stores/streamStatus'
import { useToasts } from '../stores/toast'

const NAV = [
  { to: '/o/city-care', label: 'Visitor' },
  { to: '/staff', label: 'Staff console' },
  { to: '/admin', label: 'Org admin' },
  { to: '/platform', label: 'Platform admin' },
  { to: '/display', label: 'Venue display' },
]

export function Layout() {
  return (
    <div className="min-h-screen">
      <DemoBar />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2 font-semibold text-slate-900">
            <span className="grid size-7 place-items-center rounded-md bg-brand-600 text-xs font-bold text-white">Q</span>
            QueueLess
          </NavLink>
          <nav className="flex flex-wrap gap-1">
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  clsx(
                    'rounded-md px-3 py-1.5 text-sm font-medium',
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100',
                  )
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <UserMenu />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
      <Toaster />
    </div>
  )
}

/** Demo hint in demo builds; everywhere, a warning while live updates are down */
function DemoBar() {
  const online = useStreamStatus((s) => s.online)
  if (online && !DEMO) return null
  return (
    <div className={clsx('text-xs', online ? 'bg-slate-900 text-slate-300' : 'bg-amber-500 text-amber-950')}>
      <div className="mx-auto max-w-6xl px-4 py-1.5">
        {online
          ? 'Demo build. Sign in with a demo account, or run the simulator to keep the queues moving.'
          : 'Live updates disconnected. Reconnecting…'}
      </div>
    </div>
  )
}

export function Toaster() {
  const { toasts, dismiss } = useToasts()
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => dismiss(t.id)}
          className={clsx(
            'pointer-events-auto rounded-lg px-4 py-2.5 text-sm font-medium shadow-lg',
            t.tone === 'error' && 'bg-red-600 text-white',
            t.tone === 'success' && 'bg-slate-900 text-white',
            t.tone === 'info' && 'bg-white text-slate-900 ring-1 ring-slate-200',
          )}
        >
          {t.message}
        </button>
      ))}
    </div>
  )
}

function UserMenu() {
  const { status, me } = useAuth()
  const staff = useMembership('ST', 'OA')
  const { counterId, setCounter } = useSession()
  const qc = useQueryClient()
  const navigate = useNavigate()

  if (status === 'loading') return <div className="ml-auto h-8 w-24" />
  if (status === 'signedOut' || !me) {
    return (
      <Link to="/login" className="ml-auto rounded-md px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50">
        Sign in
      </Link>
    )
  }
  return (
    <div className="ml-auto flex items-center gap-3 text-sm">
      <span className="text-slate-600">
        <span className="font-medium text-slate-900">{me.user.name}</span>
        <span className="hidden text-slate-500 sm:inline"> · {me.user.email}</span>
      </span>
      <button
        className="rounded-md px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100"
        onClick={async () => {
          // STF-01: signing out releases the counter
          if (counterId && staff) await api.releaseCounter(staff.orgSlug, counterId).catch(() => {})
          setCounter(null)
          await auth.logout()
          qc.clear()
          navigate('/')
        }}
      >
        Sign out
      </button>
    </div>
  )
}
