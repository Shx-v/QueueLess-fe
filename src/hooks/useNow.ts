import { useEffect, useState } from 'react'
import type { WaitEstimate } from '../api/types'

/** EST-02 range for visitors; null means no counter is open. */
export function formatEstimate(e: WaitEstimate | null) {
  if (!e) return 'Waiting for a counter to open'
  if (e.maxMinutes <= 5) return 'Under 5 min'
  return `${e.minMinutes}–${e.maxMinutes} min`
}

/** Re-renders every `ms` so elapsed times stay current. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

/** Whole minutes since an ISO time. */
export function minutesSince(isoTime: string, now: number) {
  return Math.max(0, Math.floor((now - new Date(isoTime).getTime()) / 60_000))
}

export function formatMinutes(m: number) {
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min`
  return `${Math.floor(m / 60)} h ${m % 60} min`
}
