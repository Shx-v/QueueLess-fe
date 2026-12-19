# QueueLess web

The QueueLess React app: visitor, staff console, org admin, platform admin and venue display. The API lives in its own repo and is deployed separately.

## Run locally

```sh
npm install
npm run dev     # http://localhost:5173
npm run build   # type-check + production build
npm run lint
```

In development, Vite proxies `/api` to the API, including the live event stream. By default that's `http://localhost:4000`. To use the deployed API instead, create `.env.local`:

```
API_PROXY_TARGET=https://queueless-be.onrender.com
```

The browser only talks to `localhost:5173`, so sign-in cookies and Google sign-in work the same as with a local API. The API's `WEB_ORIGIN` must be `http://localhost:5173`.

## Deploy (Render static site)

`render.yaml` defines the site. Render runs `npm ci && npm run build` and serves `dist/`, with two rewrites, in this order:

1. `/api/*` → `https://queueless-be.onrender.com/api/*`: the API, forwarded through this site's own address.
2. `/*` → `/index.html`: the single-page app, so reloading `/staff` works.

The first rule is what makes sign-in work. The API's sign-in cookie is `SameSite=Strict`, and `onrender.com` is a public suffix, so `queueless-fe.onrender.com` and `queueless-be.onrender.com` are different sites: called directly, the browser would never send the cookie. Through the rewrite the browser only sees this site, exactly as with the Vite proxy in development. So **leave `VITE_API_URL` unset**; set it only if the API moves to the same site (e.g. `app.` and `api.` on your own domain).

If the site was created in the dashboard rather than from the Blueprint, add the same two rules under **Redirects/Rewrites**, `/api/*` first.

Settings on the API service to match:

- `WEB_ORIGIN=https://queueless-fe.onrender.com,http://localhost:5173`
- `GOOGLE_REDIRECT_URI` unset, so Google's callback is `https://queueless-fe.onrender.com/api/auth/google/callback` (through the rewrite). Register that URI in Google Cloud Console, next to `http://localhost:5173/api/auth/google/callback`.

| Build variable | Value |
|---|---|
| `VITE_DEMO` | `true` shows the demo accounts and demo hint; `false` (default) for real use |
| `VITE_API_URL` | Leave unset (see above) |

Vite bakes these into the build, so after changing one, redeploy.

Checklist before real users:

- Remove the seeded demo accounts from the production database, or change their passwords: the default demo password is public.
- Keep `VITE_DEMO=false`.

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
├── config.ts           # build settings: API_BASE (VITE_API_URL), DEMO (VITE_DEMO)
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

Staff, Org Admin and Platform Admin screens need an account; the visitor pages work for guests. In development and demo builds, the sign-in page lists the seeded demo accounts.

- The access token is kept in memory only (`stores/auth.ts`); the refresh cookie is httpOnly. On page load the app silently calls `/api/auth/refresh`.
- `api/client.ts` sends the token, and on a `401` refreshes once and retries. Concurrent refreshes share one request; a `409` (another tab is mid-refresh) waits and retries.
- "Continue with Google" is a plain link to the API's `/auth/google`; the API does the whole OAuth flow and redirects back with the refresh cookie set. Errors come back as `/login?error=…`.
- `RequireRole` guards screens by role. It's only for the UI; the API checks the same roles on every request.

## Not built yet

- Invites and display device pairing.
- Types are kept in step with the API by hand; next is generating them from the API's `openapi.json` and using openapi-fetch.
- P1 and later: remote join and check-in, no-shows, priority, journeys, alerts and push, reports.
- No shadcn/ui, React Hook Form or tests yet; the UI primitives in `components/ui.tsx` are placeholders for shadcn.
