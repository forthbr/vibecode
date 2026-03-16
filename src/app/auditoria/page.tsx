'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle2, RotateCcw, ScrollText, Sparkles, XCircle } from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { getAssignments, getCurrentSession, getResidents, getResetVoteDetails } from '@/lib/actions'
import { useSessionStore } from '@/lib/store/session'
import type { Resident, TaskAssignment, TaskAssignmentApproval } from '@/lib/types'

type ResetVoteDetail = {
  id: string
  created_at: string
  resident: Resident | Resident[] | null
}

type AuditEntry = {
  id: string
  createdAt: string
  type: 'assignment' | 'completion' | 'approval' | 'cancellation' | 'reset_vote'
  title: string
  subtitle: string
  detail?: string
}

const TYPE_STYLES: Record<AuditEntry['type'], string> = {
  assignment: 'bg-violet-500/15 text-violet-300',
  completion: 'bg-emerald-500/15 text-emerald-300',
  approval: 'bg-sky-500/15 text-sky-300',
  cancellation: 'bg-red-500/15 text-red-300',
  reset_vote: 'bg-amber-500/15 text-amber-300',
}

export default function AuditoriaPage() {
  const router = useRouter()
  const session = useSessionStore((s) => s.session)
  const setSession = useSessionStore((s) => s.setSession)

  const [booted, setBooted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [residents, setResidents] = useState<Resident[]>([])
  const [assignments, setAssignments] = useState<TaskAssignment[]>([])
  const [resetVotes, setResetVotes] = useState<ResetVoteDetail[]>([])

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

    const [residentList, assignmentList, resetVoteList] = await Promise.all([
      getResidents(session.house.id),
      getAssignments(session.house.id),
      getResetVoteDetails(session.house.id),
    ])

    setResidents(residentList)
    setAssignments(assignmentList)
    setResetVotes(resetVoteList as unknown as ResetVoteDetail[])
    setLoading(false)
  }, [session])

  useEffect(() => {
    if (!session) return
    const timer = setTimeout(() => {
      void refresh()
    }, 0)

    return () => clearTimeout(timer)
  }, [session, refresh])

  const entries = useMemo<AuditEntry[]>(() => {
    const assignmentEntries = assignments.flatMap((assignment) => {
      const items: AuditEntry[] = []
      const taskName = assignment.task?.name ?? 'Tarefa'
      const assignerName = assignment.assignedBy?.name ?? 'Alguém'
      const assigneeName = assignment.assignedTo?.name ?? 'Alguém'
      const isSelfClaimed = assignment.assigned_by === assignment.assigned_to

      items.push({
        id: `${assignment.id}-created`,
        createdAt: assignment.created_at,
        type: 'assignment',
        title: isSelfClaimed ? `${assigneeName} pegou ${taskName}` : `${assignerName} atribuiu ${taskName}`,
        subtitle: isSelfClaimed ? `${assigneeName} assumiu a tarefa por conta própria` : `${taskName} foi enviada para ${assigneeName}`,
        detail: `${assignment.points} pts`,
      })

      if (assignment.completed_at) {
        items.push({
          id: `${assignment.id}-completed`,
          createdAt: assignment.completed_at,
          type: 'completion',
          title: `${assigneeName} marcou ${taskName} como concluída`,
          subtitle: assignment.status === 'awaiting_approval'
            ? 'A tarefa está aguardando aprovação da casa'
            : 'A conclusão da tarefa foi registrada',
          detail: `${assignment.points} pts`,
        })
      }

      for (const approval of assignment.approvals ?? []) {
        const typedApproval = approval as TaskAssignmentApproval
        items.push({
          id: `${assignment.id}-approval-${typedApproval.id}`,
          createdAt: typedApproval.created_at,
          type: 'approval',
          title: `${typedApproval.resident?.name ?? 'Alguém'} aprovou ${taskName}`,
          subtitle: `${assigneeName} recebeu uma aprovação`,
          detail: `${assignment.points} pts`,
        })
      }

      if (assignment.status === 'cancelled') {
        items.push({
          id: `${assignment.id}-cancelled`,
          createdAt: assignment.completed_at ?? assignment.created_at,
          type: 'cancellation',
          title: `${taskName} foi cancelada`,
          subtitle: isSelfClaimed ? `${assigneeName} desistiu da própria tarefa` : `${assignerName} cancelou a atribuição`,
          detail: `${assignment.points} pts`,
        })
      }

      return items
    })

    const resetEntries = resetVotes.map((vote) => {
      const resident = Array.isArray(vote.resident) ? vote.resident[0] ?? null : vote.resident
      return {
      id: `reset-${vote.id}`,
      createdAt: vote.created_at,
      type: 'reset_vote' as const,
      title: `${resident?.name ?? 'Alguém'} votou no reset`,
      subtitle: 'Voto registrado para zerar os pontos da casa',
      }
    })

    return [...assignmentEntries, ...resetEntries].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  }, [assignments, resetVotes])

  if (!booted) {
    return <main className="mx-auto max-w-4xl px-4 py-20 text-center text-zinc-600">Carregando sessao...</main>
  }

  if (!session) return null

  return (
    <>
      <Navbar residents={residents} />
      <main className="mx-auto max-w-4xl px-4 py-6">
        <div className="mb-6 flex items-center gap-3">
          <button
            onClick={() => router.push('/dashboard')}
            className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-xl font-bold">Auditoria</h1>
            <p className="text-sm text-zinc-500">Histórico de tarefas, aprovações, cancelamentos e reset.</p>
          </div>
        </div>

        <section className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/20 text-violet-300">
              <ScrollText className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold">Registro da casa</p>
              <p className="text-sm text-zinc-500">Tudo que impacta tarefas e pontos aparece aqui em ordem cronológica.</p>
            </div>
          </div>
        </section>

        {loading ? (
          <div className="py-20 text-center text-zinc-600">Carregando...</div>
        ) : entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 px-6 py-12 text-center text-zinc-600">
            Ainda não há eventos para auditar.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {entries.map((entry) => (
              <AuditCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </main>
    </>
  )
}

function AuditCard({ entry }: { entry: AuditEntry }) {
  const icon = {
    assignment: <Sparkles className="h-4 w-4" />,
    completion: <CheckCircle2 className="h-4 w-4" />,
    approval: <CheckCircle2 className="h-4 w-4" />,
    cancellation: <XCircle className="h-4 w-4" />,
    reset_vote: <RotateCcw className="h-4 w-4" />,
  }[entry.type]

  return (
    <article className="rounded-2xl bg-zinc-800 px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center gap-2">
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${TYPE_STYLES[entry.type]}`}>
              {icon}
              {labelForType(entry.type)}
            </span>
            <span className="text-xs text-zinc-500">{formatDate(entry.createdAt)}</span>
          </div>
          <p className="font-medium leading-snug">{entry.title}</p>
          <p className="mt-1 text-sm text-zinc-500">{entry.subtitle}</p>
        </div>
        {entry.detail && (
          <span className="rounded-full bg-zinc-700 px-2.5 py-0.5 text-xs font-semibold text-zinc-300">
            {entry.detail}
          </span>
        )}
      </div>
    </article>
  )
}

function labelForType(type: AuditEntry['type']) {
  switch (type) {
    case 'assignment':
      return 'Atribuição'
    case 'completion':
      return 'Conclusão'
    case 'approval':
      return 'Aprovação'
    case 'cancellation':
      return 'Cancelamento'
    case 'reset_vote':
      return 'Reset'
  }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value))
}
