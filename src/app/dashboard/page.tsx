'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useSessionStore } from '@/lib/store/session'
import { claimTask, getAssignments, getCurrentSession, getResidents, getResetVotes, getTasks } from '@/lib/actions'
import { Navbar } from '@/components/Navbar'
import { AssignModal } from '@/components/AssignModal'
import { AssignmentList } from '@/components/AssignmentList'
import { ResetVote } from '@/components/ResetVote'
import { toast } from 'sonner'
import { Trophy, ListTodo, Users } from 'lucide-react'
import type { Task, Resident, TaskAssignment } from '@/lib/types'

type Tab = 'tasks' | 'mine' | 'ranking'

const ROOM_LABELS: Record<string, string> = {
  'cozinha':        'Cozinha',
  'sala':           'Sala',
  'área de serviço':'Área de Serviço',
  'varanda':        'Varanda',
  'geral':          'Geral',
}

export default function DashboardPage() {
  const router     = useRouter()
  const session    = useSessionStore((s) => s.session)
  const setSession = useSessionStore((s) => s.setSession)
  const [booted, setBooted]             = useState(false)

  const [tab, setTab]                   = useState<Tab>('tasks')
  const [tasks, setTasks]               = useState<Task[]>([])
  const [residents, setResidents]       = useState<Resident[]>([])
  const [assignments, setAssignments]   = useState<TaskAssignment[]>([])
  const [resetVotes, setResetVotes]     = useState<string[]>([])
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [loading, setLoading]           = useState(true)

  // Redirecionar se não há sessão
  useEffect(() => {
    const timer = setTimeout(() => {
      setBooted(true)
    }, 0)

    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!booted) return
    if (session) return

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
  }, [booted, router, session, setSession])

  const refresh = useCallback(async () => {
    if (!session) return
    const [t, r, a, v] = await Promise.all([
      getTasks(session.house.id),
      getResidents(session.house.id),
      getAssignments(session.house.id),
      getResetVotes(session.house.id),
    ])
    setTasks(t)
    setResidents(r)
    setAssignments(a)
    setResetVotes(v)
    setLoading(false)
  }, [session])

  useEffect(() => {
    if (!session) return
    const timer = setTimeout(() => {
      void refresh()
    }, 0)

    return () => clearTimeout(timer)
  }, [session, refresh])

  if (!booted) {
    return <main className="mx-auto max-w-4xl px-4 py-20 text-center text-zinc-600">Carregando sessao...</main>
  }

  if (!session) return null

  const me          = residents.find((r) => r.id === session.resident.id) ?? session.resident
  const myPending   = assignments.filter((a) => a.assigned_to === me.id && a.status === 'pending')
  const tasksByRoom = tasks.reduce<Record<string, Task[]>>((acc, t) => {
    const room = t.room ?? 'geral'
    acc[room] = acc[room] ?? []
    acc[room].push(t)
    return acc
  }, {})

  const rankingList = [...residents].sort((a, b) => b.points - a.points)

  async function handleClaimTask(task: Task) {
    if (!session) return

    try {
      await claimTask({
        houseId: session.house.id,
        taskId: task.id,
        residentId: me.id,
        points: task.default_points,
      })
      toast.success('Tarefa pega. Conclua ela para ganhar os pontos.')
      await refresh()
      setTab('mine')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao pegar tarefa.')
    }
  }

  return (
    <>
      <Navbar residents={residents} />

      <main className="mx-auto max-w-4xl px-4 py-6">
        {/* Alerta de tarefas pendentes */}
        {myPending.length > 0 && (
          <div
            onClick={() => setTab('mine')}
            className="mb-4 cursor-pointer rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300 transition hover:bg-amber-500/20"
          >
            Voce tem <strong>{myPending.length}</strong> tarefa{myPending.length > 1 ? 's' : ''} pendente{myPending.length > 1 ? 's' : ''} para concluir.
          </div>
        )}

        {/* Tabs */}
        <div className="mb-6 flex gap-1 rounded-xl bg-zinc-900 p-1">
          {([
            ['tasks',   <ListTodo key="t" className="h-4 w-4" />, 'Tarefas'],
            ['mine',    <Users    key="m" className="h-4 w-4" />, 'Atribuídas'],
            ['ranking', <Trophy   key="r" className="h-4 w-4" />, 'Ranking'],
          ] as const).map(([id, icon, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
                tab === id ? 'bg-zinc-700 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {icon}{label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-20 text-center text-zinc-600">Carregando...</div>
        ) : (
          <>
            {/* ── Tab: Tarefas ─────────────────────────────────── */}
            {tab === 'tasks' && (
              <div className="flex flex-col gap-6">
                {Object.entries(tasksByRoom).map(([room, roomTasks]) => (
                  <section key={room}>
                    <h2 className="mb-2 text-xs font-bold uppercase tracking-widest text-zinc-500">
                      {ROOM_LABELS[room] ?? room}
                    </h2>
                    <div className="flex flex-col gap-2">
                      {roomTasks.map((task) => {
                        const myPendingForTask = assignments.some(
                          (a) => a.task_id === task.id && a.assigned_to === me.id && a.status === 'pending'
                        )
                        const canAssign =
                          me.points >= task.default_points &&
                          residents.some((r) => r.id !== me.id && r.points < me.points)
                        return (
                          <div
                            key={task.id}
                            className="flex items-center justify-between rounded-xl bg-zinc-800 px-4 py-3"
                          >
                            <div>
                              <p className="font-medium leading-snug">{task.name}</p>
                              {task.description && (
                                <p className="text-xs text-zinc-500">{task.description}</p>
                              )}
                            </div>
                            <div className="ml-4 flex shrink-0 items-center gap-3">
                              <span className="rounded-full bg-violet-700/30 px-2.5 py-0.5 text-sm font-bold text-violet-300">
                                {task.default_points}pt
                              </span>
                              <button
                                onClick={() => handleClaimTask(task)}
                                disabled={myPendingForTask}
                                className="rounded-lg bg-emerald-600/20 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-600/40 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {myPendingForTask ? 'Ja pegou' : 'Pegar tarefa'}
                              </button>
                              {canAssign && (
                                <button
                                  onClick={() => setSelectedTask(task)}
                                  className="rounded-lg bg-violet-600/20 px-3 py-1.5 text-xs font-semibold text-violet-300 transition hover:bg-violet-600/40"
                                >
                                  Atribuir
                                </button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {/* ── Tab: Atribuídas ──────────────────────────────── */}
            {tab === 'mine' && (
              <div className="flex flex-col gap-6">
                <AssignmentList assignments={assignments} me={me} onRefresh={refresh} />
                <ResetVote
                  houseId={session.house.id}
                  me={me}
                  residents={residents}
                  votes={resetVotes}
                  onRefresh={refresh}
                />
              </div>
            )}

            {/* ── Tab: Ranking ─────────────────────────────────── */}
            {tab === 'ranking' && (
              <div className="flex flex-col gap-2">
                {rankingList.map((r, i) => (
                  <div
                    key={r.id}
                    className={`flex items-center gap-4 rounded-xl px-4 py-3 ${
                      r.id === me.id ? 'bg-violet-700/20 ring-1 ring-violet-700' : 'bg-zinc-800'
                    }`}
                  >
                    <span className={`w-6 text-center font-bold ${i === 0 ? 'text-amber-400' : 'text-zinc-600'}`}>
                      {i + 1}
                    </span>
                    <span className="flex-1 font-medium">{r.name}</span>
                    <span className="font-bold text-violet-300">{r.points} pts</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Modal de atribuição */}
      {selectedTask && (
        <AssignModal
          task={selectedTask}
          me={me}
          residents={residents}
          houseId={session.house.id}
          onClose={() => setSelectedTask(null)}
          onSuccess={refresh}
        />
      )}
    </>
  )
}
