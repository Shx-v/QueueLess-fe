# queueless-web

The QueueLess React app: visitor, staff console, org admin, platform admin and venue display.
Product docs live in [`../docs`](../docs) (README, FEATURES, TECH_STACK).

## Run

Start [queueless-api](../queueless-api) first (port 4000). Vite proxies `/api` to it, including the live event stream.

```sh
npm install
npm run dev     # http://localhost:5173
npm run build   # type-check + production build
```

To keep the queues moving, run [queueless-simulator](../queueless-simulator) too.

To call an API somewhere else, set `VITE_API_URL` (e.g. `http://localhost:4000/api`); the API's `WEB_ORIGIN` must then allow this app's address.

TECH_STACK.md calls for pnpm; it isn't installed on this machine yet, so npm is used for now. Switching is `pnpm import` then `pnpm install`.

## Routes

| Path | Role | Features |
|---|---|---|
| `/o/:slug` | Visitor | JOIN-01 pick a service and take a token (guest: name + phone) |
| `/o/:slug/t/:tokenId` | Visitor | LIVE-02 live position, estimate, now serving; JOIN-03 cancel |
| `/staff` | Staff | STF-01 sign in to a counter, STF-02 call next (optimistic), STF-03 arrived / complete / recall, STF-04 live queue |
| `/admin` | Org Admin | ANL-01 live operations overview, services and counters |
| `/platform` | Platform Admin | PLAT-04 aggregate usage across organisations |
| `/display` | Display | DSP-01 now serving + up next, chime on new calls |

Try `/o/ward-12-office` to see a suspended organisation.

## Layout

```
src/
├── api/
│   ├── types.ts        # API response shapes (by hand until openapi-typescript)
│   └── client.ts       # fetch calls + the SSE stream with backoff reconnect
├── queries/
│   ├── keys.ts         # query key factory
│   ├── hooks.ts        # useQuery / useMutation hooks, optimistic staff actions
│   └── useQueueStream.ts  # stream events → cache invalidation
├── stores/             # Zustand: auth (token, me), session (counter, guest tokens), toasts, stream status
├── components/         # Layout, small UI primitives
└── routes/             # one folder per role
```

## Signing in

Staff, Org Admin and Platform Admin screens need an account; the visitor pages work for guests. The demo accounts are listed on the sign-in page and in queueless-api's README.

- The access token is kept in memory only (`stores/auth.ts`); the refresh cookie is httpOnly. On page load the app silently calls `/api/auth/refresh`.
- `api/client.ts` sends the token, and on a `401` refreshes once and retries. Concurrent refreshes share one request; a `409` (another tab is mid-refresh) waits and retries.
- "Continue with Google" is a plain link to `/api/auth/google`; the API does the whole OAuth flow and redirects back with the refresh cookie set. Errors come back as `/login?error=…`.
- `RequireRole` guards screens by role. It's only for the UI; the API checks the same roles on every request.

## Not built yet

- Invites and display device pairing (see queueless-api's README).
- Types are kept in step with the API by hand; next is generating them from the API's `openapi.json` and using openapi-fetch.
- P1 and later: remote join and check-in, no-shows, priority, journeys, alerts and push, reports.
- No shadcn/ui, React Hook Form or tests yet; the UI primitives in `components/ui.tsx` are placeholders for shadcn.
