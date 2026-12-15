// Client-only state (Zustand): the counter the staff member holds, and the
// tokens taken as a guest on this device. Nothing here comes from the server.
// Saved to localStorage so a reload keeps your counter and your token links.

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SessionState {
  counterId: string | null
  /** Guest tokenIds taken on this device, per org slug */
  myTokens: Record<string, string[]>
  setCounter: (id: string | null) => void
  addMyToken: (slug: string, tokenId: string) => void
}

export const useSession = create<SessionState>()(
  persist(
    (set, get) => ({
      counterId: null,
      myTokens: {},
      setCounter: (counterId) => set({ counterId }),
      addMyToken: (slug, tokenId) => {
        const list = get().myTokens[slug] ?? []
        if (!list.includes(tokenId)) set({ myTokens: { ...get().myTokens, [slug]: [...list, tokenId] } })
      },
    }),
    { name: 'queueless-session' },
  ),
)
