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

`render.yaml` defines the site: Dashboard → **New → Blueprint** → this repo. Render runs `npm ci && npm run build`, serves `dist/`, sends every path to `index.html` (so reloading `/staff` works), and adds basic security headers.

| Build variable | Value |
|---|---|
| `VITE_API_URL` | The API's base URL, e.g. `https://api.yourdomain.com/api` |
| `VITE_DEMO` | `true` shows the demo accounts and demo hint; `false` (default) for real use |

Vite bakes these into the build, so after changing one, redeploy.

**The web app and the API must be the same site.** Sign-in uses a `SameSite=Strict` cookie set by the API, which the browser only sends to it from the same site. `app.yourdomain.com` + `api.yourdomain.com` works. Two `*.onrender.com` addresses don't: `onrender.com` is a public suffix, so each subdomain is its own site. Add your domains under **Settings → Custom Domains** on both services.

Then update the API's settings on Render and redeploy it:

- `WEB_ORIGIN=https://app.yourdomain.com` (CORS and post-sign-in redirects)
- `GOOGLE_REDIRECT_URI=https://api.yourdomain.com/api/auth/google/callback`, also added as an Authorized redirect URI in Google Cloud Console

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
