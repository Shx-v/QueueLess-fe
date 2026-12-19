// Build-time settings (Vite inlines import.meta.env at build time).

/**
 * Where the API lives. Unset in development: Vite proxies /api (vite.config.ts).
 * Set for a deployed build, e.g. https://api.example.com/api
 */
export const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

/**
 * Demo helpers: the demo-accounts list on the sign-in page and the hint bar.
 * Always on in development; in a deployed build only with VITE_DEMO=true.
 */
export const DEMO = import.meta.env.DEV || import.meta.env.VITE_DEMO === 'true'
