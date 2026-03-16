'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { voteReset } from '@/lib/actions'
import { RotateCcw } from 'lucide-react'
import type { Resident } from '@/lib/types'

interface ResetVoteProps {
  houseId: string
  me: Resident
  residents: Resident[]
  votes: string[]          // resident_ids que já votaram
  onRefresh: () => void
}

export function ResetVote({ houseId, me, residents, votes, onRefresh }: ResetVoteProps) {
  const [loading, setLoading] = useState(false)
  const hasVoted = votes.includes(me.id)
  const total    = residents.length
  const count    = votes.length

  async function handleVote() {
    setLoading(true)
    try {
      await voteReset(houseId, me.id)
      toast.success(
        count + 1 === total
          ? 'Unanimidade! Pontos zerados.'
          : `Voto registrado. ${count + 1}/${total} votos.`
      )
      onRefresh()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Erro ao votar.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold">Reset de pontos</p>
          <p className="text-sm text-zinc-500">
            {count === 0
              ? 'Nenhum voto ainda. Todos precisam concordar.'
              : `${count} de ${total} votos · faltam ${total - count}`}
          </p>
          {count > 0 && (
            <div className="mt-1.5 flex gap-1">
              {residents.map((r) => (
                <span
                  key={r.id}
                  title={r.name}
                  className={`h-2 w-2 rounded-full ${votes.includes(r.id) ? 'bg-violet-500' : 'bg-zinc-700'}`}
                />
              ))}
            </div>
          )}
        </div>
        <button
          onClick={handleVote}
          disabled={loading || hasVoted}
          className="flex shrink-0 items-center gap-2 rounded-xl bg-zinc-800 px-4 py-2 text-sm font-semibold transition hover:bg-zinc-700 disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" />
          {hasVoted ? 'Votado' : 'Votar reset'}
        </button>
      </div>
    </div>
  )
}
