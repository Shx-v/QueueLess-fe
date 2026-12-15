import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { ApiError, auth } from './api/client'
import { Layout } from './components/Layout'
import { RequireRole } from './components/RequireRole'
import { PageState } from './components/ui'
import './index.css'
import { OrgOverview } from './routes/admin/OrgOverview'
import { Login } from './routes/auth/Login'
import { Register } from './routes/auth/Register'
import { Display } from './routes/display/Display'
import { Home } from './routes/Home'
import { PlatformOverview } from './routes/platform/PlatformOverview'
import { StaffConsole } from './routes/staff/StaffConsole'
import { MyToken } from './routes/visitor/MyToken'
import { OrgJoin } from './routes/visitor/OrgJoin'

const queryClient = new QueryClient({
  defaultOptions: {
    // Live data arrives through the stream, so don't refetch on every focus
    queries: {
      staleTime: 10_000,
      refetchOnWindowFocus: false,
      // 4xx answers won't change on retry; only retry network and server errors
      retry: (count, e) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && count < 2,
    },
  },
})

const router = createBrowserRouter([
  { path: '/display', element: <Display /> },
  { path: '/display/:slug', element: <Display /> },
  {
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: '/o/:slug', element: <OrgJoin /> },
      { path: '/o/:slug/t/:tokenId', element: <MyToken /> },
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
      {
        path: '/staff',
        element: (
          <RequireRole orgRoles={['ST', 'OA']}>
            {(me) => {
              const m = me.memberships.find((x) => x.role === 'ST' || x.role === 'OA')!
              return <StaffConsole key={m.orgSlug} slug={m.orgSlug} orgName={m.orgName} me={me} />
            }}
          </RequireRole>
        ),
      },
      {
        path: '/admin',
        element: (
          <RequireRole orgRoles={['OA']}>
            {(me) => <OrgOverview slug={me.memberships.find((x) => x.role === 'OA')!.orgSlug} />}
          </RequireRole>
        ),
      },
      {
        path: '/platform',
        element: <RequireRole platform>{() => <PlatformOverview />}</RequireRole>,
      },
      { path: '*', element: <PageState title="Page not found" /> },
    ],
  },
])

// Sign back in silently from the refresh cookie, if there is one
void auth.restore()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
