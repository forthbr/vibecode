'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useSessionStore } from '@/lib/store/session'
import {
  getCurrentSession,
  getResidents, getTasks,
  createResident, createCustomTask, updateTaskPoints,
} from '@/lib/actions'
import { Navbar } from '@/components/Navbar'
import { toast } from 'sonner'
import { UserPlus, PlusCircle, Pencil, Check, X, ArrowLeft } from 'lucide-react'
import type { Resident, Task } from '@/lib/types'

export default function AdminPage() {
  const router  = useRouter()
  const session = useSessionStore((s) => s.session)
  const setSession = useSessionStore((s) => s.setSession)
  const [booted, setBooted] = useState(false)

  const [residents, setResidents] = useState<Resident[]>([])
  const [tasks, setTasks]         = useState<Task[]>([])
  const [loading, setLoading]     = useState(true)

  // Novo morador
  const [newName, setNewName]       = useState('')
  const [newIsAdmin, setNewIsAdmin] = useState(false)

  // Nova tarefa custom
  const [customName, setCustomName]   = useState('')
  const [customPts, setCustomPts]     = useState(1)
  const [customRoom, setCustomRoom]   = useState('')

  // Edição de pontos de tarefa
  const [editingTask, setEditingTask]     = useState<string | null>(null)
  const [editingPoints, setEditingPoints] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setBooted(true)
    }, 0)

    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!booted) return
    if (!session) {
      const timer = setTimeout(() => {
        void (async () => {
          const current = await getCurrentSession()
          if (!current) {
            router.replace('/')
            return
          }
          setSession(current)
        })()
      }, 0)

      return () => clearTimeout(timer)
    }
    if (!session.resident.is_admin) { router.replace('/dashboard'); return }
  }, [booted, router, session, setSession])

  const refresh = useCallback(async () => {
    if (!session) return
    const [r, t] = await Promise.all([
      getResidents(session.house.id),
      getTasks(session.house.id),
    ])
    setResidents(r)
    setTasks(t)
    setLoading(false)
  }, [session])

  useEffect(() => {
    if (!session) return
    const timer = setTimeout(() => {
      void refresh()
    }, 0)

    return () => clearTimeout(timer)
  }, [session, refresh])

  async function handleAddResident(e: React.FormEvent) {
    e.preventDefault()
    if (!session || !newName.trim()) return
    try {
      await createResident(session.house.id, newName.trim(), newIsAdmin)
      toast.success('Morador adicionado.')
      setNewName(''); setNewIsAdmin(false)
      refresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro.')
    }
  }

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault()
    if (!session || !customName.trim()) return
    try {
      await createCustomTask(session.house.id, customName.trim(), customPts, customRoom || null)
      toast.success('Tarefa adicionada.')
      setCustomName(''); setCustomPts(1); setCustomRoom('')
      refresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro.')
    }
  }

  async function handleSavePoints(taskId: string) {
    try {
      await updateTaskPoints(taskId, editingPoints)
      toast.success('Pontos atualizados.')
      setEditingTask(null)
      refresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro.')
    }
  }

  if (!booted) {
    return <main className="mx-auto max-w-4xl px-4 py-20 text-center text-zinc-600">Carregando sessao...</main>
  }

  if (!session) return null

  const rooms = ['cozinha', 'sala', 'área de serviço', 'varanda', 'geral']

  return (
    <>
      <Navbar residents={residents} />
      <main className="mx-auto max-w-4xl px-4 py-6">
        <div className="mb-6 flex items-center gap-3">
          <button onClick={() => router.push('/dashboard')} className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-xl font-bold">Administração</h1>
        </div>

        {loading ? (
          <div className="py-20 text-center text-zinc-600">Carregando...</div>
        ) : (
          <div className="flex flex-col gap-8">

            {/* ── Moradores ──────────────────────────────── */}
            <section>
              <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-zinc-500">Moradores</h2>
              <div className="flex flex-col gap-2 mb-4">
                {residents.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-xl bg-zinc-800 px-4 py-3">
                    <span className="font-medium">{r.name}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-violet-300 font-bold">{r.points} pts</span>
                      {r.is_admin && <span className="rounded-full bg-violet-700/30 px-2 py-0.5 text-xs text-violet-400">admin</span>}
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddResident} className="flex gap-2">
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nome do novo morador"
                  className="flex-1 rounded-xl bg-zinc-800 px-4 py-2.5 outline-none ring-1 ring-zinc-700 focus:ring-violet-500"
                />
                <label className="flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3 py-2.5 text-sm text-zinc-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newIsAdmin}
                    onChange={(e) => setNewIsAdmin(e.target.checked)}
                    className="accent-violet-500"
                  />
                  admin
                </label>
                <button
                  type="submit"
                  disabled={!newName.trim()}
                  className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2.5 font-semibold transition hover:bg-violet-500 disabled:opacity-50"
                >
                  <UserPlus className="h-4 w-4" /> Adicionar
                </button>
              </form>
            </section>

            {/* ── Tarefas ──────────────────────────────── */}
            <section>
              <h2 className="mb-3 text-xs font-bold uppercase tracking-widest text-zinc-500">Tarefas & Pontos</h2>
              <div className="flex flex-col gap-2 mb-4">
                {tasks.map((t) => (
                  <div key={t.id} className="flex items-center justify-between rounded-xl bg-zinc-800 px-4 py-3">
                    <div>
                      <p className="font-medium leading-snug">{t.name}</p>
                      {t.room && <p className="text-xs text-zinc-500 capitalize">{t.room}</p>}
                    </div>
                    <div className="flex items-center gap-2 ml-4 shrink-0">
                      {editingTask === t.id ? (
                        <>
                          <input
                            type="number"
                            min={1}
                            value={editingPoints}
                            onChange={(e) => setEditingPoints(Number(e.target.value))}
                            className="w-16 rounded-lg bg-zinc-700 px-2 py-1 text-center outline-none ring-1 ring-violet-500"
                          />
                          <button onClick={() => handleSavePoints(t.id)} className="rounded-lg p-1.5 text-emerald-400 hover:bg-zinc-700">
                            <Check className="h-4 w-4" />
                          </button>
                          <button onClick={() => setEditingTask(null)} className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-700">
                            <X className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <span className="rounded-full bg-violet-700/30 px-2.5 py-0.5 text-sm font-bold text-violet-300">
                            {t.default_points}pt
                          </span>
                          <button
                            onClick={() => { setEditingTask(t.id); setEditingPoints(t.default_points) }}
                            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-700 hover:text-zinc-300"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Nova tarefa custom */}
              <form onSubmit={handleAddTask} className="flex flex-col gap-2 rounded-xl border border-dashed border-zinc-700 p-4">
                <p className="mb-1 text-sm font-semibold text-zinc-400">Nova tarefa customizada</p>
                <div className="flex gap-2">
                  <input
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Nome da tarefa"
                    className="flex-1 rounded-xl bg-zinc-800 px-4 py-2.5 outline-none ring-1 ring-zinc-700 focus:ring-violet-500"
                  />
                  <input
                    type="number"
                    min={1}
                    value={customPts}
                    onChange={(e) => setCustomPts(Number(e.target.value))}
                    className="w-20 rounded-xl bg-zinc-800 px-3 py-2.5 text-center outline-none ring-1 ring-zinc-700 focus:ring-violet-500"
                    placeholder="pts"
                  />
                </div>
                <div className="flex gap-2">
                  <select
                    value={customRoom}
                    onChange={(e) => setCustomRoom(e.target.value)}
                    className="flex-1 rounded-xl bg-zinc-800 px-4 py-2.5 outline-none ring-1 ring-zinc-700 focus:ring-violet-500"
                  >
                    <option value="">Cômodo (opcional)</option>
                    {rooms.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <button
                    type="submit"
                    disabled={!customName.trim()}
                    className="flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2.5 font-semibold transition hover:bg-violet-500 disabled:opacity-50"
                  >
                    <PlusCircle className="h-4 w-4" /> Criar
                  </button>
                </div>
              </form>
            </section>

          </div>
        )}
      </main>
    </>
  )
}
