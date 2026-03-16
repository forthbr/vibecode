'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { assignTask } from '@/lib/actions'
import { X } from 'lucide-react'
import type { Task, Resident } from '@/lib/types'

interface AssignModalProps {
  task: Task
  me: Resident
  residents: Resident[]
  houseId: string
  onClose: () => void
  onSuccess: () => void
}

export function AssignModal({ task, me, residents, houseId, onClose, onSuccess }: AssignModalProps) {
  const [selectedResident, setSelectedResident] = useState('')
  const [points, setPoints]   = useState(task.default_points)
  const [level, setLevel]     = useState<number | undefined>(undefined)
  const [note, setNote]       = useState('')
  const [loading, setLoading] = useState(false)

  const hasLevels = task.name.toLowerCase().includes('louça')
  const levelPoints: Record<number, number> = { 1: 1, 2: 2, 3: 3 }

  const eligible = residents.filter(
    (r) => r.id !== me.id && r.points < me.points
  )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedResident) { toast.error('Selecione um morador.'); return }
    const finalPoints = hasLevels && level ? levelPoints[level] : points
    if (me.points < finalPoints) { toast.error('Pontos insuficientes.'); return }

    setLoading(true)
    try {
      await assignTask({
        houseId,
        taskId:     task.id,
        assignedBy: me.id,
        assignedTo: selectedResident,
        points:     finalPoints,
        level:      hasLevels ? level : undefined,
        note:       note || undefined,
      })
      toast.success('Tarefa atribuída!')
      onSuccess()
      onClose()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao atribuir tarefa.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-2xl bg-zinc-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold">{task.name}</h2>
            {task.description && <p className="mt-0.5 text-sm text-zinc-500">{task.description}</p>}
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-zinc-500 hover:text-zinc-300">
            <X className="h-5 w-5" />
          </button>
        </div>

        {eligible.length === 0 ? (
          <p className="rounded-xl bg-zinc-800 px-4 py-3 text-sm text-zinc-400">
            Nenhum morador tem menos pontos que você no momento.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Seleção de morador */}
            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-400">Atribuir para</label>
              <div className="flex flex-col gap-2">
                {eligible.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedResident(r.id)}
                    className={`flex items-center justify-between rounded-xl px-4 py-2.5 transition ${
                      selectedResident === r.id
                        ? 'bg-violet-600 text-white'
                        : 'bg-zinc-800 hover:bg-zinc-700'
                    }`}
                  >
                    <span>{r.name}</span>
                    <span className="text-sm opacity-70">{r.points} pts</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Nível (louça) */}
            {hasLevels && (
              <div>
                <label className="mb-1 block text-sm font-medium text-zinc-400">Nível da louça</label>
                <div className="flex gap-2">
                  {[1, 2, 3].map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLevel(l)}
                      className={`flex-1 rounded-xl py-2 text-sm font-semibold transition ${
                        level === l ? 'bg-violet-600 text-white' : 'bg-zinc-800 hover:bg-zinc-700'
                      }`}
                    >
                      Nível {l} <span className="opacity-70">({levelPoints[l]}pt)</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Pontos (tarefas sem nível) */}
            {!hasLevels && (
              <div>
                <label className="mb-1 block text-sm font-medium text-zinc-400">
                  Pontos <span className="text-zinc-600">(padrão: {task.default_points})</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={me.points}
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                  className="w-full rounded-xl bg-zinc-800 px-4 py-2.5 outline-none ring-1 ring-zinc-700 focus:ring-violet-500"
                />
              </div>
            )}

            {/* Observação */}
            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-400">Observação (opcional)</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Algum detalhe extra..."
                className="w-full rounded-xl bg-zinc-800 px-4 py-2.5 outline-none ring-1 ring-zinc-700 focus:ring-violet-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !selectedResident || (hasLevels && !level)}
              className="rounded-xl bg-violet-600 py-3 font-semibold transition hover:bg-violet-500 disabled:opacity-50"
            >
              {loading ? 'Atribuindo...' : `Atribuir (−${hasLevels && level ? levelPoints[level] : points} pts seus)`}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
