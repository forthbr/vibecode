'use client'

import { useSessionStore } from '@/lib/store/session'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import type { Session } from '@/lib/types'

export function useRequireSession(): Session {
  const session = useSessionStore((s) => s.session)
  const router  = useRouter()
  useEffect(() => {
    if (!session) router.replace('/')
  }, [session, router])
  return session!
}
