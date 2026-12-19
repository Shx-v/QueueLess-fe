// The only module the UI calls for data: the QueueLess API over REST, plus the
// SSE stream. In development Vite proxies /api to the API (vite.config.ts); a
// deployed build calls VITE_API_URL directly (src/config.ts).
// Next step per TECH_STACK: generate types from openapi.json and use openapi-fetch.

import { API_BASE as BASE } from '../config'
import { useAuth } from '../stores/auth'
import type {
  Counter,
  CounterQueue,
  DisplayBoard,
  Me,
  MyTokenView,
  Org,
  PlatformOverview,
  QueueEvent,
  Service,
  ServiceOverview,
  ServiceSummary,
  Token,
} from './types'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function send(path: string, body: unknown, token: string | null) {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  try {
    return await fetch(`${BASE}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      // Send the refresh cookie to the API, also when it's on another origin
      // (api.example.com). The API must be the same *site* for the cookie to go.
      credentials: 'include',
    })
  } catch {
    throw new ApiError(0, "Can't reach QueueLess right now. Check your connection and try again.")
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T
  const json = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, json?.error?.message ?? `Request failed (${res.status})`)
  return json as T
}

/** Sends the access token; on 401 refreshes it once and retries. */
async function request<T>(path: string, body?: unknown): Promise<T> {
  const token = useAuth.getState().accessToken
  let res = await send(path, body, token)
  if (res.status === 401 && token) {
    const fresh = await refreshAccessToken()
    if (fresh) res = await send(path, body, fresh)
  }
  return parseResponse<T>(res)
}

// --- Auth (AUTH-01, AUTH-04) ----------------------------------------------------------

let refreshing: Promise<string | null> | null = null

/**
 * Exchanges the refresh cookie for a new access token. Concurrent callers
 * share one request. A 409 means another tab just rotated the cookie, so it
 * waits briefly and retries with the cookie that tab received.
 */
export function refreshAccessToken(): Promise<string | null> {
  refreshing ??= (async () => {
    try {
      // 409: another tab is mid-rotation. Its response sets the new cookie,
      // so wait and retry (the API allows 10 s for this).
      for (let attempt = 0; attempt < 8; attempt++) {
        const res = await send('/auth/refresh', {}, null)
        if (res.status === 409) {
          await new Promise((r) => setTimeout(r, 500))
          continue
        }
        if (!res.ok) {
          useAuth.getState().signOut()
          return null
        }
        const { accessToken } = await parseResponse<{ accessToken: string }>(res)
        useAuth.getState().setToken(accessToken)
        return accessToken
      }
      // Still racing after ~4 s: keep the session, the next request will retry
      if (useAuth.getState().status === 'loading') useAuth.getState().signOut()
      return useAuth.getState().accessToken
    } catch {
      return useAuth.getState().accessToken
    } finally {
      refreshing = null
    }
  })()
  return refreshing
}

async function startSession(res: Response) {
  const { accessToken } = await parseResponse<{ accessToken: string }>(res)
  useAuth.getState().setToken(accessToken)
  useAuth.getState().setMe(await request<Me>('/auth/me'))
}

export const auth = {
  /** On page load: silently sign back in from the refresh cookie, if any */
  restore: async () => {
    if (!(await refreshAccessToken())) return
    try {
      useAuth.getState().setMe(await request<Me>('/auth/me'))
    } catch {
      useAuth.getState().signOut()
    }
  },
  login: async (email: string, password: string) => startSession(await send('/auth/login', { email, password }, null)),
  register: async (input: { name: string; email: string; password: string }) =>
    startSession(await send('/auth/register', input, null)),
  logout: async () => {
    await send('/auth/logout', {}, null).catch(() => {})
    useAuth.getState().signOut()
  },
  reloadMe: async () => useAuth.getState().setMe(await request<Me>('/auth/me')),
  providers: () => request<{ google: boolean }>('/auth/providers'),
  /** Full-page redirect: the API sends the browser to Google and back (AUTH-02) */
  googleUrl: (next: string) => `${BASE}/auth/google?next=${encodeURIComponent(next)}`,
}

const org = (slug: string) => `/orgs/${encodeURIComponent(slug)}`

export const api = {
  getOrg: (slug: string) => request<Org>(org(slug)),
  listServiceSummaries: (slug: string) => request<ServiceSummary[]>(`${org(slug)}/services/summary`),
  listServices: (slug: string) => request<Service[]>(`${org(slug)}/services`),
  listCounters: (slug: string) => request<Counter[]>(`${org(slug)}/counters`),
  getMyToken: (slug: string, tokenId: string) => request<MyTokenView>(`${org(slug)}/tokens/${tokenId}`),
  getCounterQueue: (slug: string, counterId: string) =>
    request<CounterQueue>(`${org(slug)}/counters/${counterId}/queue`),
  getDisplayBoard: (slug: string) => request<DisplayBoard>(`${org(slug)}/display`),
  getOrgOverview: (slug: string) => request<ServiceOverview[]>(`${org(slug)}/overview`),
  getPlatformOverview: () => request<PlatformOverview>('/platform/overview'),

  joinQueue: (slug: string, input: { serviceId: string; name?: string; phone?: string }) =>
    request<Token>(`${org(slug)}/tokens`, input),
  cancelToken: (slug: string, tokenId: string) => request<Token>(`${org(slug)}/tokens/${tokenId}/cancel`, {}),
  getMyTokens: (slug: string) => request<Token[]>(`${org(slug)}/my-tokens`),
  claimCounter: (slug: string, counterId: string) => request<Counter>(`${org(slug)}/counters/${counterId}/claim`, {}),
  releaseCounter: (slug: string, counterId: string) =>
    request<Counter>(`${org(slug)}/counters/${counterId}/release`, {}),
  callNext: (slug: string, counterId: string) => request<Token>(`${org(slug)}/counters/${counterId}/call-next`, {}),
  markArrived: (slug: string, tokenId: string) => request<Token>(`${org(slug)}/tokens/${tokenId}/arrived`, {}),
  completeToken: (slug: string, tokenId: string) => request<Token>(`${org(slug)}/tokens/${tokenId}/complete`, {}),
  recallToken: (slug: string, tokenId: string) => request<Token>(`${org(slug)}/tokens/${tokenId}/recall`, {}),
}

const EVENT_TYPES: QueueEvent['type'][] = [
  'token.joined',
  'token.called',
  'token.state_changed',
  'counter.changed',
  'service.changed',
]

/**
 * Opens the org's event stream. EventSource's own reconnect is not used: on
 * error the stream is closed and reopened with increasing delays (1 s … 30 s),
 * and `onReconnect` fires so callers can refetch what they missed. With stream
 * tickets (TECH_STACK §5) each reopen will fetch a fresh ticket here.
 */
export function openStream(
  slug: string,
  handlers: { onEvent: (e: QueueEvent) => void; onReconnect: () => void; onStatus?: (online: boolean) => void },
) {
  let source: EventSource | null = null
  let attempt = 0
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let closed = false

  const connect = () => {
    source = new EventSource(`${BASE}${org(slug)}/stream`)
    source.onopen = () => {
      if (attempt > 0) handlers.onReconnect()
      attempt = 0
      handlers.onStatus?.(true)
    }
    for (const type of EVENT_TYPES) {
      source.addEventListener(type, (msg) => handlers.onEvent(JSON.parse((msg as MessageEvent).data)))
    }
    source.onerror = () => {
      source?.close()
      handlers.onStatus?.(false)
      if (closed) return
      const delay = Math.min(30_000, 1000 * 2 ** attempt) * (0.75 + Math.random() * 0.5)
      attempt++
      retryTimer = setTimeout(connect, delay)
    }
  }
  connect()

  return () => {
    closed = true
    clearTimeout(retryTimer)
    source?.close()
  }
}
