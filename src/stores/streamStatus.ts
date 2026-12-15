import { create } from 'zustand'

/** Whether the live stream is connected, for the offline banner (DSP-02 style). */
export const useStreamStatus = create<{ online: boolean; setOnline: (online: boolean) => void }>((set) => ({
  online: true,
  setOnline: (online) => set({ online }),
}))
