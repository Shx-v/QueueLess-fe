import clsx from 'clsx'
import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router'
import type { QueueEvent } from '../../api/types'
import { useDisplayBoard } from '../../queries/hooks'
import { useQueueStream } from '../../queries/useQueueStream'

/** Two-tone chime for a new call (DSP-01), made with Web Audio so there's no asset. */
function chime() {
  try {
    const ctx = new AudioContext()
    ;[660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.25)
      gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + i * 0.25 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.25 + 0.6)
      osc.connect(gain).connect(ctx.destination)
      osc.start(ctx.currentTime + i * 0.25)
      osc.stop(ctx.currentTime + i * 0.25 + 0.6)
    })
  } catch {
    // Audio blocked until the page gets a click; the highlight still shows
  }
}

/** DSP-01: full-screen now-serving board. Token numbers only, never names. */
export function Display() {
  const { slug = 'city-care' } = useParams()
  const board = useDisplayBoard(slug)
  const [highlight, setHighlight] = useState<string | null>(null)
  const [sound, setSound] = useState(false)

  const onEvent = useCallback(
    (e: QueueEvent) => {
      if (e.type !== 'token.called' || !e.tokenId) return
      setHighlight(e.tokenId)
      if (sound) chime()
    },
    [sound],
  )
  useQueueStream(slug, onEvent)

  if (!board.data) return <div className="min-h-screen bg-slate-950" />
  const { org, nowServing, upNext } = board.data

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-white">
      <header className="flex items-center justify-between border-b border-white/10 px-8 py-5">
        <h1 className="text-2xl font-semibold">{org.name}</h1>
        <div className="flex items-center gap-4 text-sm text-slate-400">
          <button className="rounded px-2 py-1 hover:bg-white/10" onClick={() => setSound(!sound)}>
            {sound ? '🔔 Chime on' : '🔕 Chime off'}
          </button>
          <Link to="/" className="rounded px-2 py-1 hover:bg-white/10">
            Exit display
          </Link>
        </div>
      </header>

      <div className="grid flex-1 gap-8 p-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-400">Now serving</h2>
          <div className="mt-4 grid gap-3">
            {nowServing.length === 0 && <p className="text-xl text-slate-500">Please wait to be called.</p>}
            {nowServing.map(({ token, counterName }) => (
              <div
                key={token.id}
                className={clsx(
                  'flex items-center justify-between rounded-xl bg-white/5 px-6 py-4',
                  token.state === 'CALLED' && 'ring-2 ring-amber-400',
                  highlight === token.id && 'animate-flash',
                )}
              >
                <span className="font-mono text-5xl font-bold tracking-tight">{token.number}</span>
                <span className="flex items-center gap-3 text-2xl text-slate-300">
                  <span aria-hidden>→</span>
                  <span className="font-semibold text-white">{counterName}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-400">Up next</h2>
          <div className="mt-4 space-y-5">
            {upNext.map(({ service, tokens }) => (
              <div key={service.id}>
                <h3 className="text-lg font-medium text-slate-300">{service.name}</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {tokens.length === 0 && <span className="text-slate-600">No one waiting</span>}
                  {tokens.map((t) => (
                    <span key={t.id} className="rounded-lg bg-white/10 px-3 py-1.5 font-mono text-xl font-semibold">
                      {t.number}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
