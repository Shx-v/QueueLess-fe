import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import type { ServiceSummary } from '../../api/types'
import { Badge, Button, Card, Loading, PageState, StateBadge } from '../../components/ui'
import { formatEstimate } from '../../hooks/useNow'
import { useJoinQueue, useMyServerTokens, useMyToken, useOrg, useServiceSummaries } from '../../queries/hooks'
import { useQueueStream } from '../../queries/useQueueStream'
import { useAuth } from '../../stores/auth'
import { useSession } from '../../stores/session'

// Stable fallback: a new [] on every render would make the Zustand selector loop
const NO_TOKENS: string[] = []

/** JOIN-01: the organisation's public page, where a visitor picks a service. */
export function OrgJoin() {
  const { slug = '' } = useParams()
  const org = useOrg(slug)
  const services = useServiceSummaries(slug)
  const localTokens = useSession((s) => s.myTokens[slug] ?? NO_TOKENS)
  const signedIn = useAuth((s) => s.status === 'signedIn')
  const serverTokens = useMyServerTokens(slug, signedIn)
  // Guest tokens from this device, plus a signed-in visitor's tokens from any device
  const myTokens = useMemo(
    () => [...new Set([...(serverTokens.data?.map((t) => t.id) ?? []), ...localTokens])],
    [serverTokens.data, localTokens],
  )
  const [joining, setJoining] = useState<ServiceSummary | null>(null)
  useQueueStream(slug)

  if (org.isPending) return <Loading />
  if (org.isError) return <PageState title="Organisation not found" body="Check the link or QR code and try again." />
  if (org.data.status === 'SUSPENDED') {
    return (
      <PageState title={org.data.name} body="Service temporarily unavailable. Please check back later." />
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold">{org.data.name}</h1>
      <p className="mt-1 text-slate-600">Take a token and wait anywhere. We'll show you when it's nearly your turn.</p>

      {myTokens.length > 0 && (
        <Card className="mt-6 p-4">
          <h2 className="text-sm font-semibold text-slate-700">Your tokens</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {myTokens.map((id) => (
              <MyTokenChip key={id} slug={slug} tokenId={id} />
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-6 space-y-3">
        {services.isPending && <Loading />}
        {services.data?.length === 0 && <PageState title="No services yet" body="This organisation hasn't set up any queues." />}
        {services.data?.map((s) => (
          <Card key={s.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-semibold">{s.name}</h2>
                {s.status !== 'OPEN' && <Badge tone="amber">{s.status === 'PAUSED' ? 'Not taking new visitors' : 'Closed'}</Badge>}
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {s.waiting} waiting · {s.openCounters} {s.openCounters === 1 ? 'counter' : 'counters'} open
              </p>
              {s.status === 'OPEN' && (
                <p className="mt-0.5 text-sm text-slate-600">
                  Estimated wait: <span className="font-medium text-slate-900">{formatEstimate(s.estimate)}</span>
                </p>
              )}
            </div>
            <Button disabled={s.status !== 'OPEN'} onClick={() => setJoining(s)}>
              Take a token
            </Button>
          </Card>
        ))}
      </div>

      {joining && <JoinDialog slug={slug} service={joining} onClose={() => setJoining(null)} />}
    </div>
  )
}

function MyTokenChip({ slug, tokenId }: { slug: string; tokenId: string }) {
  const { data } = useMyToken(slug, tokenId)
  if (!data) return null
  return (
    <li>
      <Link
        to={`/o/${slug}/t/${tokenId}`}
        className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm hover:bg-slate-50"
      >
        <span className="font-mono font-semibold">{data.token.number}</span>
        <StateBadge state={data.token.state} />
      </Link>
    </li>
  )
}

function JoinDialog({ slug, service, onClose }: { slug: string; service: ServiceSummary; onClose: () => void }) {
  const me = useAuth((s) => s.me)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const join = useJoinQueue(slug)
  const addMyToken = useSession((s) => s.addMyToken)
  const navigate = useNavigate()
  const phoneOk = phone.replace(/\D/g, '').length >= 10

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-slate-900/40 p-4" onClick={onClose}>
      <Card className="w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold">Join {service.name}</h2>
        <p className="mt-1 text-sm text-slate-600">
          {me ? (
            <>Joining as <span className="font-medium text-slate-900">{me.user.name}</span>.</>
          ) : (
            <>
              No account needed. Your phone number keeps you to one token per queue.{' '}
              <Link to={`/login?next=/o/${slug}`} className="text-brand-700 underline">Sign in</Link> instead
            </>
          )}
        </p>
        <form
          className="mt-5 space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            join.mutate(
              me ? { serviceId: service.id } : { serviceId: service.id, name, phone },
              {
                onSuccess: (token) => {
                  addMyToken(slug, token.id)
                  navigate(`/o/${slug}/t/${token.id}`)
                },
              },
            )
          }}
        >
          {!me && (
          <>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Name</span>
            <input
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-600 focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Phone</span>
            <input
              required
              type="tel"
              inputMode="tel"
              placeholder="98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-600 focus:outline-none"
            />
          </label>
          </>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={(!me && (!name.trim() || !phoneOk)) || join.isPending}>
              {join.isPending ? 'Joining…' : 'Take token'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
