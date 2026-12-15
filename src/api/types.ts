// Shapes the API will return. Once queueless-api publishes openapi.json,
// these get replaced by types generated with openapi-typescript (pnpm gen:api).

export const TOKEN_STATES = [
  'WAITING_REMOTE',
  'WAITING',
  'CALLED',
  'SERVING',
  'COMPLETED',
  'TRANSFERRED',
  'DROPPED',
  'CANCELLED',
  'EXPIRED',
] as const
export type TokenState = (typeof TOKEN_STATES)[number]

export type OrgStatus = 'ACTIVE' | 'SUSPENDED'
export type ServiceStatus = 'OPEN' | 'PAUSED' | 'CLOSED'
export type CounterStatus = 'OPEN' | 'CLOSED'

export interface Org {
  id: string
  slug: string
  name: string
  timeZone: string
  status: OrgStatus
}

export interface Service {
  id: string
  orgId: string
  name: string
  prefix: string
  defaultServiceMinutes: number
  avgServiceMinutes: number
  status: ServiceStatus
}

export interface Counter {
  id: string
  orgId: string
  name: string
  serviceIds: string[]
  status: CounterStatus
  /** Name of the staff member signed in to this counter (STF-01), or null */
  heldBy: string | null
  heldByUserId: string | null
}

/** A token as staff see it: includes the visitor's name. */
export interface Token {
  id: string
  orgId: string
  serviceId: string
  number: string
  seq: number
  state: TokenState
  joinedAt: string
  calledAt?: string
  serviceStartedAt?: string
  serviceEndedAt?: string
  counterId?: string
  visitorName: string
  guest: boolean
}

/** A token as everyone else sees it: never another visitor's name (LIVE-01). */
export type PublicToken = Pick<Token, 'id' | 'number' | 'serviceId' | 'state' | 'counterId'>

export interface WaitEstimate {
  /** Rounded to 5 min. Null when no counter serving the service is open (EST-02). */
  minMinutes: number
  maxMinutes: number
}

export interface ServiceSummary extends Service {
  waiting: number
  openCounters: number
  /** Estimate for someone joining now */
  estimate: WaitEstimate | null
}

export interface MyTokenView {
  token: Token
  serviceName: string
  /** 1-based place among waiting tokens, null once called */
  position: number | null
  estimate: WaitEstimate | null
  nowServing: string[]
  counterName: string | null
}

export interface CounterQueue {
  counter: Counter
  /** Tokens currently CALLED or SERVING at this counter */
  current: Token[]
  waiting: Token[]
}

export interface DisplayBoard {
  org: Org
  nowServing: { token: PublicToken; counterName: string; calledAt?: string }[]
  upNext: { service: Service; tokens: PublicToken[] }[]
}

export interface ServiceOverview {
  service: Service
  waiting: number
  longestWaitMinutes: number
  openCounters: number
  servedToday: number
}

export interface PlatformOrgRow extends Org {
  tokensToday: number
  tokens30d: number
}

export interface PlatformOverview {
  orgs: PlatformOrgRow[]
  activeStreams: number
  errorsPerMinute: number
}

export type OrgRole = 'OA' | 'ST' | 'VI'

export interface Me {
  user: { id: string; email: string; name: string; platformRole: 'PA' | null }
  memberships: { orgId: string; orgSlug: string; orgName: string; role: OrgRole }[]
}

export interface QueueEvent {
  type: 'token.joined' | 'token.called' | 'token.state_changed' | 'counter.changed' | 'service.changed'
  orgId: string
  serviceId?: string
  tokenId?: string
}
