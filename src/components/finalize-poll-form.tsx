"use client"

import { useState } from "react"
import { finalizePoll } from "@/actions/polls"
import { Button } from "@/components/ui/button"

type ResultRow = {
  tournamentGameId: string
  title: string
  consoleTag: string | null
  voteCount: number
}

export function FinalizePollForm({
  pollId,
  results,
  numWinnersNeeded,
}: {
  pollId: string
  results: ResultRow[]
  numWinnersNeeded: number | null
}) {
  const suggestedCount = numWinnersNeeded ?? 1
  const cutoffVotes = results[suggestedCount - 1]?.voteCount
  const suggested = results
    .filter((r) => cutoffVotes !== undefined && r.voteCount >= cutoffVotes && r.voteCount > 0)
    .map((r) => r.tournamentGameId)

  const [selected, setSelected] = useState<Set<string>>(new Set(suggested))

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <form action={finalizePoll} className="space-y-3">
      <input type="hidden" name="pollId" value={pollId} />
      <input
        type="hidden"
        name="winningTournamentGameIds"
        value={JSON.stringify([...selected])}
      />

      <div className="space-y-1 rounded-md border p-3">
        {results.map((r, i) => (
          <label
            key={r.tournamentGameId}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <span className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={selected.has(r.tournamentGameId)}
                onChange={() => toggle(r.tournamentGameId)}
                className="size-4"
              />
              <span className="text-muted-foreground">{i + 1}.</span>
              {r.title}
              {r.consoleTag && (
                <span className="text-muted-foreground">({r.consoleTag})</span>
              )}
            </span>
            <span className="text-muted-foreground">
              {r.voteCount} vote{r.voteCount === 1 ? "" : "s"}
            </span>
          </label>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        Suggested winners are pre-checked based on votes ({numWinnersNeeded ?? 1} needed) — adjust
        for ties, then finalize.
      </p>

      <Button type="submit" size="sm">
        Finalize poll
      </Button>
    </form>
  )
}
