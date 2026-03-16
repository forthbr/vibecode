import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Session, Resident } from '@/lib/types'

interface SessionStore {
  session: Session | null
  setSession: (s: Session) => void
  updateResident: (r: Resident) => void
  clearSession: () => void
}

export const useSessionStore = create<SessionStore>()(
  persist(
    (set) => ({
      session: null,
      setSession: (session) => set({ session }),
      updateResident: (resident) =>
        set((state) =>
          state.session ? { session: { ...state.session, resident } } : {}
        ),
      clearSession: () => set({ session: null }),
    }),
    { name: 'casa-session' }
  )
)
