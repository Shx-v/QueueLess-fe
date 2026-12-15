// The access token lives only in memory (never localStorage). The refresh
// token is an httpOnly cookie the browser sends to /api/auth/refresh, so a
// reload signs you back in silently (TECH_STACK §7).

import { create } from 'zustand'
import type { Me, OrgRole } from '../api/types'

interface AuthState {
  status: 'loading' | 'signedIn' | 'signedOut'
  accessToken: string | null
  me: Me | null
  setToken: (accessToken: string) => void
  setMe: (me: Me) => void
  signOut: () => void
}

export const useAuth = create<AuthState>((set) => ({
  status: 'loading',
  accessToken: null,
  me: null,
  setToken: (accessToken) => set({ accessToken }),
  setMe: (me) => set({ me, status: 'signedIn' }),
  signOut: () => set({ accessToken: null, me: null, status: 'signedOut' }),
}))

/** The first organisation where the user has one of these roles */
export function useMembership(...roles: OrgRole[]) {
  return useAuth((s) => s.me?.memberships.find((m) => roles.includes(m.role)) ?? null)
}
