'use client'

import { useRouter } from 'next/navigation'
import { useSessionStore } from '@/lib/store/session'
import { logoutHouseSession } from '@/lib/actions'
import { Home, Settings, LogOut, ScrollText } from 'lucide-react'
import type { Resident } from '@/lib/types'

interface NavbarProps {
  residents: Resident[]
}

export function Navbar({ residents }: NavbarProps) {
  const router       = useRouter()
  const session      = useSessionStore((s) => s.session)
  const clearSession = useSessionStore((s) => s.clearSession)

  if (!session) return null

  const me = residents.find((r) => r.id === session.resident.id) ?? session.resident
  const rank = [...residents].sort((a, b) => b.points - a.points).findIndex((r) => r.id === me.id) + 1

  async function handleLogout() {
    await logoutHouseSession()
    clearSession()
    router.push('/')
  }

  return (
    <header className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur sticky top-0 z-10">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600">
            <Home className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-none">{session.house.name}</p>
            <p className="text-xs text-zinc-500">código: {session.house.code}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-semibold leading-none">{me.name}</p>
            <p className="text-xs text-zinc-500">
              <span className="font-bold text-violet-400">{me.points} pts</span>
              {' · '}#{rank}
            </p>
          </div>
          <button
            onClick={() => router.push('/auditoria')}
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
            title="Auditoria"
          >
            <ScrollText className="h-5 w-5" />
          </button>
          {me.is_admin && (
            <button
              onClick={() => router.push('/admin')}
              className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
              title="Administração"
            >
              <Settings className="h-5 w-5" />
            </button>
          )}
          <button
            onClick={() => { void handleLogout() }}
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-red-400"
            title="Sair"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>
    </header>
  )
}
