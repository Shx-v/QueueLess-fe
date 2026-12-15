import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { openStream } from '../api/client'
import type { QueueEvent } from '../api/types'
import { useStreamStatus } from '../stores/streamStatus'
import { orgKeys } from './keys'

/**
 * LIVE-01: keeps an organisation's queries live from its SSE stream.
 * Events carry ids only, so each one invalidates the org's queries (batched),
 * and a reconnect refetches everything to catch up on missed events.
 */
export function useQueueStream(slug: string, onEvent?: (e: QueueEvent) => void) {
  const qc = useQueryClient()
  const setOnline = useStreamStatus((s) => s.setOnline)
  const onEventRef = useRef(onEvent)
  useEffect(() => {
    onEventRef.current = onEvent
  })

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null
    const invalidate = () => {
      if (timer) return
      timer = setTimeout(() => {
        timer = null
        qc.invalidateQueries({ queryKey: orgKeys.all(slug) })
      }, 100)
    }
    const close = openStream(slug, {
      onEvent: (e) => {
        onEventRef.current?.(e)
        invalidate()
      },
      onReconnect: invalidate,
      onStatus: setOnline,
    })
    return () => {
      close()
      if (timer) clearTimeout(timer)
    }
  }, [slug, qc, setOnline])
}
