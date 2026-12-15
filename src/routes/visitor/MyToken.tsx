import clsx from 'clsx'
import { useCallback } from 'react'
import { Link, useParams } from 'react-router'
import type { QueueEvent } from '../../api/types'
import { Button, Card, Loading, PageState, StateBadge } from '../../components/ui'
import { formatEstimate } from '../../hooks/useNow'
import { useCancelToken, useMyToken } from '../../queries/hooks'
import { useQueueStream } from '../../queries/useQueueStream'
import { toast } from '../../stores/toast'

const ALMOST_THRESHOLD = 3 // D6

/** LIVE-02: the visitor's live view of their token. */
export function MyToken() {
  const { slug = '', tokenId = '' } = useParams()
  const view = useMyToken(slug, tokenId)
  const cancel = useCancelToken(slug)

  const onEvent = useCallback(
    (e: QueueEvent) => {
      if (e.type === 'token.called' && e.tokenId === tokenId) {
        toast("It's your turn!", 'success')
        navigator.vibrate?.([200, 100, 200])
      }
    },
    [tokenId],
  )
  useQueueStream(slug, onEvent)

  if (view.isPending) return <Loading />
  if (view.isError) {
    return (
      <PageState
        title="Token not found"
        body={view.error.message}
        action={
          <Link to={`/o/${slug}`}>
            <Button>Take a new token</Button>
          </Link>
        }
      />
    )
  }

  const { token, serviceName, position, estimate, nowServing, counterName } = view.data
  const active = ['WAITING', 'WAITING_REMOTE', 'CALLED'].includes(token.state)
  const called = token.state === 'CALLED'
  const almost = position !== null && position <= ALMOST_THRESHOLD

  return (
    <div className="mx-auto max-w-md">
      <Link to={`/o/${slug}`} className="text-sm text-slate-600 hover:underline">
        ← All services
      </Link>

      <Card className={clsx('mt-4 overflow-hidden', called && 'ring-2 ring-amber-400')}>
        <div className={clsx('px-6 py-8 text-center', called ? 'bg-amber-50' : 'bg-brand-50')}>
          <p className="text-sm font-medium text-slate-600">{serviceName}</p>
          <p className="mt-2 font-mono text-6xl font-bold tracking-tight text-slate-900">{token.number}</p>
          <div className="mt-3">
            <StateBadge state={token.state} />
          </div>
        </div>

        <div className="space-y-4 px-6 py-6">
          {called && (
            <div className="rounded-lg bg-amber-100 p-4 text-center">
              <p className="text-lg font-semibold text-amber-900">It's your turn</p>
              <p className="mt-1 text-amber-900">
                Please go to <span className="font-semibold">{counterName}</span>
              </p>
            </div>
          )}

          {token.state === 'SERVING' && (
            <p className="text-center text-slate-700">
              You're being served at <span className="font-semibold">{counterName}</span>.
            </p>
          )}

          {position !== null && (
            <>
              {almost && (
                <div className="rounded-lg bg-brand-100 p-3 text-center text-sm font-medium text-brand-900">
                  Almost your turn. Please return to the waiting area.
                </div>
              )}
              <dl className="grid grid-cols-2 gap-4 text-center">
                <div className="rounded-lg bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">Your position</dt>
                  <dd className="mt-1 text-2xl font-semibold">{position}</dd>
                </div>
                <div className="rounded-lg bg-slate-50 p-3">
                  <dt className="text-xs text-slate-500">Estimated wait</dt>
                  <dd className="mt-1 text-lg font-semibold">{formatEstimate(estimate)}</dd>
                </div>
              </dl>
            </>
          )}

          {active && (
            <p className="text-center text-sm text-slate-600">
              Now serving: {nowServing.length ? <span className="font-mono font-medium text-slate-900">{nowServing.join(', ')}</span> : '—'}
            </p>
          )}

          {!active && token.state !== 'SERVING' && (
            <p className="text-center text-sm text-slate-600">This token is no longer in the queue.</p>
          )}

          {active && (
            <div className="flex justify-center pt-2">
              <Button
                variant="danger"
                size="sm"
                disabled={cancel.isPending}
                onClick={() => {
                  if (confirm(`Cancel token ${token.number}? You'll lose your place.`)) cancel.mutate(token.id)
                }}
              >
                Cancel my token
              </Button>
            </div>
          )}
        </div>
      </Card>
      <p className="mt-4 text-center text-xs text-slate-500">This page updates live. You can keep it open or come back to this link.</p>
    </div>
  )
}
