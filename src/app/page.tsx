'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Home, Plus, LogIn } from 'lucide-react'
import {
  beginHouseAccess,
  createHouse,
  createResident,
  enterHouseResident,
  getCurrentSession,
  getResidents,
} from '@/lib/actions'
import { useSessionStore } from '@/lib/store/session'
import type { House, Resident } from '@/lib/types'

type Step = 'home' | 'join-code' | 'join-name' | 'create'

export default function LoginPage() {
  const router = useRouter()
  const setSession = useSessionStore((s) => s.setSession)

  const [step, setStep] = useState<Step>('home')
  const [code, setCode]         = useState('')
  const [houseName, setHouseName] = useState('')
  const [newCode, setNewCode]   = useState('')
  const [residents, setResidents] = useState<Resident[]>([])
  const [house, setHouse]       = useState<House | null>(null)
  const [newName, setNewName]   = useState('')
  const [loading, setLoading]   = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      void (async () => {
        const current = await getCurrentSession()
        if (current) {
          setSession(current)
          router.replace('/dashboard')
        }
      })()
    }, 0)

    return () => clearTimeout(timer)
  }, [router, setSession])

  async function handleJoinCode(e: React.FormEvent) {
    e.preventDefault()
    if (!code.trim()) return
    setLoading(true)
    try {
      const normalizedCode = code.trim().toUpperCase()
      const found = await beginHouseAccess(normalizedCode)
      if (!found) {
        toast.error(`Código de casa inválido: ${normalizedCode}. Crie a casa primeiro ou confira o código salvo no Supabase.`)
        return
      }
      const list = await getResidents(found.id)
      setHouse(found)
      setResidents(list)
      setStep('join-name')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao buscar casa.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSelectResident(resident: Resident) {
    if (!house) return
    const activeResident = await enterHouseResident(house.id, resident.id)
    setSession({ house, resident: activeResident })
    router.push('/dashboard')
  }

  async function handleAddNewResident(e: React.FormEvent) {
    e.preventDefault()
    if (!house || !newName.trim()) return
    setLoading(true)
    try {
      const resident = await createResident(house.id, newName.trim())
      const activeResident = await enterHouseResident(house.id, resident.id)
      setSession({ house, resident: activeResident })
      router.push('/dashboard')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar morador.')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateHouse(e: React.FormEvent) {
    e.preventDefault()
    if (!houseName.trim() || !newCode.trim()) return
    setLoading(true)
    try {
      const created = await createHouse(houseName.trim(), newCode.trim())
      const resident = await createResident(created.id, 'Admin', true)
      const activeResident = await enterHouseResident(created.id, resident.id)
      setSession({ house: created, resident: activeResident })
      toast.success(`Casa "${created.name}" criada! Código: ${created.code}`)
      router.push('/dashboard')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao criar casa.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-600">
            <Home className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Casa Organizada</h1>
          <p className="mt-2 text-zinc-400">Tarefas da casa, sem enrolação.</p>
        </div>

        {/* ── Tela inicial ─────────────────────────────────── */}
        {step === 'home' && (
          <div className="flex flex-col gap-3">
            <button
              onClick={() => setStep('join-code')}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 font-semibold transition hover:bg-violet-500"
            >
              <LogIn className="h-5 w-5" /> Entrar em uma casa
            </button>
            <button
              onClick={() => setStep('create')}
              className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 py-3 font-semibold transition hover:bg-zinc-800"
            >
              <Plus className="h-5 w-5" /> Criar nova casa
            </button>
          </div>
        )}

        {/* ── Entrar: digitar código ────────────────────────── */}
        {step === 'join-code' && (
          <form onSubmit={handleJoinCode} className="flex flex-col gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-400">
                Código da casa
              </label>
              <input
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={8}
                placeholder="ex: CASA01"
                className="w-full rounded-xl bg-zinc-800 px-4 py-3 font-mono text-lg tracking-widest outline-none ring-1 ring-zinc-700 focus:ring-violet-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading || code.length < 4}
              className="rounded-xl bg-violet-600 py-3 font-semibold transition hover:bg-violet-500 disabled:opacity-50"
            >
              {loading ? 'Buscando...' : 'Continuar'}
            </button>
            <button type="button" onClick={() => setStep('home')} className="text-sm text-zinc-500 hover:text-zinc-300">
              Voltar
            </button>
          </form>
        )}

        {/* ── Entrar: selecionar nome ───────────────────────── */}
        {step === 'join-name' && house && (
          <div className="flex flex-col gap-4">
            <p className="text-center text-zinc-400">
              Casa: <span className="font-bold text-zinc-100">{house.name}</span>
            </p>
            <p className="text-center text-sm text-zinc-500">Quem é você?</p>
            <div className="flex flex-col gap-2">
              {residents.map((r) => (
                <button
                  key={r.id}
                  onClick={() => handleSelectResident(r)}
                  className="flex items-center justify-between rounded-xl bg-zinc-800 px-4 py-3 transition hover:bg-zinc-700"
                >
                  <span className="font-medium">{r.name}</span>
                  <span className="rounded-full bg-violet-700/40 px-2 py-0.5 text-sm font-semibold text-violet-300">
                    {r.points} pts
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-2 border-t border-zinc-800 pt-4">
              <p className="mb-2 text-sm text-zinc-500">Novo morador?</p>
              <form onSubmit={handleAddNewResident} className="flex gap-2">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Seu nome"
                  className="flex-1 rounded-xl bg-zinc-800 px-3 py-2 outline-none ring-1 ring-zinc-700 focus:ring-violet-500"
                />
                <button
                  type="submit"
                  disabled={loading || !newName.trim()}
                  className="rounded-xl bg-violet-600 px-4 py-2 font-semibold transition hover:bg-violet-500 disabled:opacity-50"
                >
                  {loading ? '...' : 'Entrar'}
                </button>
              </form>
            </div>
            <button type="button" onClick={() => setStep('join-code')} className="text-sm text-zinc-500 hover:text-zinc-300">
              Voltar
            </button>
          </div>
        )}

        {/* ── Criar casa ───────────────────────────────────── */}
        {step === 'create' && (
          <form onSubmit={handleCreateHouse} className="flex flex-col gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-400">Nome da casa</label>
              <input
                autoFocus
                value={houseName}
                onChange={(e) => setHouseName(e.target.value)}
                placeholder="ex: Repúbica das flores"
                className="w-full rounded-xl bg-zinc-800 px-4 py-3 outline-none ring-1 ring-zinc-700 focus:ring-violet-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-400">
                Código de acesso <span className="text-zinc-600">(4–8 letras/números)</span>
              </label>
              <input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                maxLength={8}
                placeholder="ex: CASA01"
                className="w-full rounded-xl bg-zinc-800 px-4 py-3 font-mono text-lg tracking-widest outline-none ring-1 ring-zinc-700 focus:ring-violet-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading || houseName.length < 2 || newCode.length < 4}
              className="rounded-xl bg-violet-600 py-3 font-semibold transition hover:bg-violet-500 disabled:opacity-50"
            >
              {loading ? 'Criando...' : 'Criar casa'}
            </button>
            <button type="button" onClick={() => setStep('home')} className="text-sm text-zinc-500 hover:text-zinc-300">
              Voltar
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
