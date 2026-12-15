import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import type { Me, OrgRole } from '../api/types'
import { useAuth } from '../stores/auth'
import { Button, Loading, PageState } from './ui'

/**
 * Guards a screen by role. This is only for the UI: the API checks the same
 * roles on every request.
 */
export function RequireRole({
  orgRoles,
  platform,
  children,
}: {
  orgRoles?: OrgRole[]
  platform?: boolean
  children: (me: Me) => ReactNode
}) {
  const { status, me } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <Loading />
  if (status === 'signedOut' || !me) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />
  }
  const allowed = platform
    ? me.user.platformRole === 'PA'
    : me.memberships.some((m) => orgRoles?.includes(m.role))
  if (!allowed) {
    return (
      <PageState
        title="You don't have access to this page"
        body={`You're signed in as ${me.user.email}, which doesn't have this role.`}
        action={
          <Link to="/">
            <Button variant="secondary">Back to start</Button>
          </Link>
        }
      />
    )
  }
  return <>{children(me)}</>
}
