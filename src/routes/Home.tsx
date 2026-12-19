import { Link } from 'react-router'
import { Card } from '../components/ui'
import { DEMO } from '../config'

const ROLES = [
  { to: '/o/city-care', title: 'Visitor', body: 'Take a token at City Care Clinic and watch your place in line live.' },
  { to: '/staff', title: 'Staff console', body: 'Sign in to a free counter, call the next visitor, mark arrived and complete.' },
  { to: '/display', title: 'Venue display', body: 'The TV in the waiting area: who is being served and who is next.' },
  { to: '/admin', title: 'Org admin', body: "City Care's live operations: queues, waits, counters." },
  { to: '/platform', title: 'Platform admin', body: 'All organisations and platform-wide usage.' },
]

export function Home() {
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Wait anywhere, arrive on time.</h1>
      <p className="mt-2 max-w-2xl text-slate-600">
        {DEMO
          ? 'Pick a role to explore. With the simulator running, bots staff other counters and new visitors keep arriving. Try the visitor view in one tab and the staff console or display in another.'
          : 'Take a token, wait wherever you like, and see live when it is nearly your turn.'}
      </p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ROLES.map((r) => (
          <Link key={r.to} to={r.to}>
            <Card className="h-full p-5 transition hover:border-brand-500 hover:shadow">
              <h2 className="font-semibold">{r.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{r.body}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
