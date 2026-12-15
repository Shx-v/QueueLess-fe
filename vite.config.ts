import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // API_PROXY_TARGET (in .env.local) points the dev server at another API,
  // e.g. the one deployed on Render. Not VITE_-prefixed: it never reaches the browser.
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.API_PROXY_TARGET || 'http://localhost:4000'

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      // The browser only ever talks to localhost:5173, so the API's cookies are
      // set for this origin and sign-in works the same against a remote API.
      // SSE streams pass through the proxy as-is.
      proxy: { '/api': { target, changeOrigin: true } },
    },
  }
})
