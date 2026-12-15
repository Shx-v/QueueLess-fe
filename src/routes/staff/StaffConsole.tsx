import { useEffect } from 'react'
import { ApiError } from '../../api/client'
import clsx from 'clsx'
import type { Counter, Me, Service, Token } from '../../api/types'
import { Badge, Button, Card, Loading, PageState, StateBadge } from '../../components/ui'
import { formatMinutes, minutesSince, useNow } from '../../hooks/useNow'
import {
  useCallNext,
  useClaimCounter,
  useCounterQueue,
  useCounters,
  useReleaseCounter,
  useServices,
  useTokenAction,
} from '../../queries/hooks'
import { useQueueStream } from '../../queries/useQueueStream'
import { useSession } from '../../stores/session'

interface DeskProps {
  slug: string
  orgName: string
  me: Me
}

/** Staff console for the org the signed-in user is staff at (ST or OA). */
export function StaffConsole(props: DeskProps) {
  useQueueStream(props.slug)
  const counterId = useSession((s) => s.counterId)
  return counterId ? <CounterDesk {...props} counterId={counterId} /> : <PickCounter {...props} />
}

/** STF-01: choose an open counter; only one staff member can hold it. */
function PickCounter({ slug, orgName, me }: DeskProps) {
  const counters = useCounters(slug)
  const services = useServices(slug)
  const setCounter = useSession((s) => s.setCounter)
  const claim = useClaimCounter(slug)

  if (counters.isPending || services.isPending) return <Loading />
  const serviceNames = (c: Counter) =>
    c.serviceIds.map((id) => services.data?.find((s) => s.id === id)?.name).join(', ')

  return (
    <div>
      <h1 className="text-2xl font-semibold">Choose your counter</h1>
      <p className="mt-1 text-slate-600">Signed in as {me.user.name} at {orgName}.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {counters.data?.map((c) => {
          const mine = c.heldByUserId === me.user.id
          const takenByOther = !!c.heldBy && !mine
          return (
            <Card key={c.id} className="flex flex-col justify-between gap-4 p-5">
              <div>
                <h2 className="font-semibold">{c.name}</h2>
                <p className="mt-1 text-sm text-slate-600">{serviceNames(c)}</p>
                <p className="mt-2 text-sm">
                  {mine ? (
                    <Badge tone="brand">Held by you</Badge>
                  ) : c.heldBy ? (
                    <Badge tone="slate">Held by {c.heldBy}</Badge>
                  ) : (
                    <Badge tone="green">Free</Badge>
                  )}
                </p>
              </div>
              <Button
                variant={takenByOther ? 'secondary' : 'primary'}
                disabled={takenByOther || claim.isPending}
                onClick={() => claim.mutate(c.id, { onSuccess: () => setCounter(c.id) })}
              >
                {mine ? 'Return to counter' : 'Sign in to counter'}
              </Button>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

function CounterDesk({ slug, me, counterId }: DeskProps & { counterId: string }) {
  const queue = useCounterQueue(slug, counterId)
  const services = useServices(slug)
  const setCounter = useSession((s) => s.setCounter)
  const release = useReleaseCounter(slug)
  const callNext = useCallNext(slug, counterId)
  const action = useTokenAction(slug, counterId)
  const now = useNow()

  // A saved counter that no longer exists (e.g. after a reseed): forget it
  const gone = queue.error instanceof ApiError && queue.error.status === 404
  useEffect(() => {
    if (gone) setCounter(null)
  }, [gone, setCounter])

  if (queue.isPending || services.isPending) return <Loading />
  if (queue.isError) {
    return (
      <PageState
        title="Can't open this counter"
        body={queue.error.message}
        action={<Button onClick={() => setCounter(null)}>Choose a counter</Button>}
      />
    )
  }
  if (queue.data.counter.heldByUserId !== me.user.id) {
    return (
      <PageState
        title={`You're no longer signed in to ${queue.data.counter.name}`}
        action={<Button onClick={() => setCounter(null)}>Choose a counter</Button>}
      />
    )
  }

  const { counter, current, waiting } = queue.data
  const serviceById = (id: string) => services.data?.find((s) => s.id === id)
  const busy = current.length > 0
  const callable = waiting.filter((t) => t.state === 'WAITING').length

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{counter.name}</h1>
          <p className="mt-1 text-slate-600">
            {counter.serviceIds.map((id) => serviceById(id)?.name).join(', ')}
          </p>
        </div>
        <Button
          variant="secondary"
          disabled={release.isPending}
          onClick={() => release.mutate(counter.id, { onSuccess: () => setCounter(null) })}
        >
          Sign out of counter
        </Button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section>
          <Card className="p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">At the counter</h2>
            {current.length === 0 && <p className="mt-4 text-slate-600">Nobody called yet.</p>}
            {current.map((t) => (
              <CurrentToken
                key={t.id}
                token={t}
                service={serviceById(t.serviceId)}
                now={now}
                pending={action.isPending}
                onAction={(a) => action.mutate({ action: a, tokenId: t.id })}
              />
            ))}
            <Button
              size="lg"
              className="mt-6 w-full"
              disabled={busy || callable === 0 || callNext.isPending}
              onClick={() => callNext.mutate()}
            >
              Call next
            </Button>
            <p className="mt-2 text-center text-xs text-slate-500">
              {busy
                ? 'Complete the current visitor to call the next one.'
                : callable === 0
                  ? 'Nobody is waiting.'
                  : `${callable} waiting. The next token is chosen by join time.`}
            </p>
          </Card>
        </section>

        <section>
          <Card>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Queue</h2>
              <span className="text-sm text-slate-500">{waiting.length} waiting</span>
            </div>
            {waiting.length === 0 ? (
              <p className="px-5 py-8 text-center text-slate-600">The queue is empty.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-left text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-2 font-medium">#</th>
                    <th className="px-2 py-2 font-medium">Token</th>
                    <th className="px-2 py-2 font-medium">Name</th>
                    <th className="px-2 py-2 font-medium">Service</th>
                    <th className="px-5 py-2 text-right font-medium">Waiting</th>
                  </tr>
                </thead>
                <tbody>
                  {waiting.map((t, i) => (
                    <tr key={t.id} className={clsx('border-t border-slate-100', i === 0 && 'bg-brand-50/50')}>
                      <td className="px-5 py-2.5 text-slate-500">{i + 1}</td>
                      <td className="px-2 py-2.5 font-mono font-semibold">{t.number}</td>
                      <td className="px-2 py-2.5">
                        {t.visitorName}
                        {t.guest && <span className="ml-2 text-xs text-slate-400">guest</span>}
                      </td>
                      <td className="px-2 py-2.5 text-slate-600">{serviceById(t.serviceId)?.name}</td>
                      <td className="px-5 py-2.5 text-right tabular-nums text-slate-600">
                        {formatMinutes(minutesSince(t.joinedAt, now))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </section>
      </div>
    </div>
  )
}

function CurrentToken({
  token,
  service,
  now,
  pending,
  onAction,
}: {
  token: Token
  service?: Service
  now: number
  pending: boolean
  onAction: (a: 'arrived' | 'complete' | 'recall') => void
}) {
  const since = token.state === 'SERVING' ? token.serviceStartedAt : token.calledAt
  return (
    <div className="mt-4 rounded-lg border border-slate-200 p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-4xl font-bold">{token.number}</p>
          <p className="mt-1 font-medium">{token.visitorName}</p>
          <p className="text-sm text-slate-600">{service?.name}</p>
        </div>
        <div className="text-right">
          <StateBadge state={token.state} />
          {since && (
            <p className="mt-2 text-xs tabular-nums text-slate-500">
              {token.state === 'SERVING'
                ? `Serving for ${formatMinutes(minutesSince(since, now))}`
                : minutesSince(since, now) < 1
                  ? 'Called just now'
                  : `Called ${formatMinutes(minutesSince(since, now))} ago`}
            </p>
          )}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {token.state === 'CALLED' && (
          <>
            <Button disabled={pending} onClick={() => onAction('arrived')}>
              Arrived
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => onAction('recall')}>
              Recall
            </Button>
          </>
        )}
        {token.state === 'SERVING' && (
          <Button disabled={pending} onClick={() => onAction('complete')}>
            Complete
          </Button>
        )}
      </div>
    </div>
  )
}
