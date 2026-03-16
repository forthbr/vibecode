'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { completeTask, cancelAssignment, approveTaskCompletion } from '@/lib/actions'
import { CheckCircle, XCircle, Clock, ChevronDown, ChevronUp } from 'lucide-react'
import type { TaskAssignment, Resident } from '@/lib/types'

interface AssignmentListProps {
  assignments: TaskAssignment[]
  me: Resident
  onRefresh: () => void
}

export function AssignmentList({ assignments, me, onRefresh }: AssignmentListProps) {
  const [expanded, setExpanded] = useState(true)

  const pending   = assignments.filter((a) => a.status === 'pending')
  const awaiting  = assignments.filter((a) => a.status === 'awaiting_approval')
  const completed = assignments.filter((a) => a.status === 'completed')

  async function handleComplete(id: string) {
    try {
      await completeTask(id, me.id)
      toast.success('Tarefa marcada como concluída.')
      onRefresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao concluir tarefa.')
    }
  }

  async function handleCancel(id: string) {
    try {
      await cancelAssignment(id, me.id)
      toast.success('Tarefa cancelada. Pontos devolvidos.')
      onRefresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao cancelar.')
    }
  }

  async function handleApprove(id: string) {
    try {
      await approveTaskCompletion(id, me.id)
      toast.success('Aprovação registrada.')
      onRefresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao aprovar tarefa.')
    }
  }

  if (assignments.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 px-6 py-10 text-center text-zinc-600">
        Nenhuma tarefa atribuída ainda.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Pendentes */}
      {pending.length > 0 && (
        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-zinc-400 uppercase tracking-wide">
            <Clock className="h-4 w-4 text-amber-400" /> Pendentes ({pending.length})
          </h3>
          <div className="flex flex-col gap-2">
            {pending.map((a) => (
              <AssignmentCard
                key={a.id}
                assignment={a}
                me={me}
                onComplete={handleComplete}
                onCancel={handleCancel}
              />
            ))}
          </div>
        </section>
      )}

      {awaiting.length > 0 && (
        <section>
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-zinc-400 uppercase tracking-wide">
            <Clock className="h-4 w-4 text-sky-400" /> Aguardando aprovação ({awaiting.length})
          </h3>
          <div className="flex flex-col gap-2">
            {awaiting.map((a) => (
              <AssignmentCard
                key={a.id}
                assignment={a}
                me={me}
                onApprove={handleApprove}
              />
            ))}
          </div>
        </section>
      )}

      {/* Concluídas (colapsáveis) */}
      {completed.length > 0 && (
        <section>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-zinc-400 uppercase tracking-wide hover:text-zinc-300"
          >
            <CheckCircle className="h-4 w-4 text-emerald-400" />
            Concluídas ({completed.length})
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {expanded && (
            <div className="flex flex-col gap-2">
              {completed.slice(0, 10).map((a) => (
                <AssignmentCard key={a.id} assignment={a} me={me} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

interface CardProps {
  assignment: TaskAssignment
  me: Resident
  onComplete?: (id: string) => void
  onCancel?: (id: string) => void
  onApprove?: (id: string) => void
}

function AssignmentCard({ assignment: a, me, onComplete, onCancel, onApprove }: CardProps) {
  const isAssignee  = a.assigned_to === me.id
  const isAssigner  = a.assigned_by === me.id
  const isSelfClaimed = a.assigned_by === a.assigned_to
  const selfClaimedLabel = isSelfClaimed
    ? isAssignee
      ? 'Você pegou esta tarefa'
      : `${a.assignedTo?.name ?? 'Outra pessoa'} pegou esta tarefa`
    : null
  const isPending   = a.status === 'pending'
  const isAwaiting  = a.status === 'awaiting_approval'
  const isCompleted = a.status === 'completed'
  const alreadyApproved = (a.approvals ?? []).some((approval) => approval.resident_id === me.id)
  const canApprove  = isAwaiting && !isAssignee && !alreadyApproved

  const levelLabel = a.level ? ` – nível ${a.level}` : ''

  return (
    <div className={`rounded-xl px-4 py-3 ${
      isCompleted ? 'bg-zinc-900 opacity-60' : 'bg-zinc-800'
    }`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className={`font-medium leading-snug ${isCompleted ? 'line-through text-zinc-500' : ''}`}>
            {a.task?.name}{levelLabel}
          </p>
          <p className="mt-0.5 text-sm text-zinc-500">
            {isSelfClaimed
              ? selfClaimedLabel
              : isAssignee
                ? `Atribuído por ${a.assignedBy?.name}`
                : `Para ${a.assignedTo?.name}`}
            {' · '}
            <span className="text-violet-400 font-semibold">{a.points} pts</span>
          </p>
          {isAwaiting && (
            <p className="mt-1 text-xs text-sky-400">
              {(a.approvals ?? []).length} aprovação(ões) registrada(s)
            </p>
          )}
          {a.note && <p className="mt-1 text-xs text-zinc-600 italic">&quot;{a.note}&quot;</p>}
        </div>

        {(isPending || isAwaiting) && (
          <div className="flex shrink-0 gap-1">
            {isAssignee && onComplete && (
              <button
                onClick={() => onComplete(a.id)}
                className="rounded-lg bg-emerald-700/30 p-1.5 text-emerald-400 transition hover:bg-emerald-700/60"
                title="Concluir tarefa"
              >
                <CheckCircle className="h-5 w-5" />
              </button>
            )}
            {canApprove && onApprove && (
              <button
                onClick={() => onApprove(a.id)}
                className="rounded-lg bg-sky-700/30 p-1.5 text-sky-400 transition hover:bg-sky-700/60"
                title="Aprovar tarefa"
              >
                <CheckCircle className="h-5 w-5" />
              </button>
            )}
            {isAssigner && onCancel && (
              <button
                onClick={() => onCancel(a.id)}
                className="rounded-lg bg-red-700/30 p-1.5 text-red-400 transition hover:bg-red-700/60"
                title="Cancelar atribuição"
              >
                <XCircle className="h-5 w-5" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
