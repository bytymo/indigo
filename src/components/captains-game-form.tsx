"use client"

import { useState } from "react"
import { recordCaptainsGameResults } from "@/actions/draft"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type TeamRow = { id: string; name: string; captainName: string; currentRank: number | null }

export function CaptainsGameForm({
  tournamentId,
  teams,
}: {
  tournamentId: string
  teams: TeamRow[]
}) {
  const [ranks, setRanks] = useState<Record<string, number>>(
    Object.fromEntries(teams.map((t) => [t.id, t.currentRank ?? 0]))
  )

  return (
    <form action={recordCaptainsGameResults} className="space-y-4">
      <input type="hidden" name="tournamentId" value={tournamentId} />
      <input
        type="hidden"
        name="ranks"
        value={JSON.stringify(teams.map((t) => ({ teamId: t.id, rank: ranks[t.id] ?? 0 })))}
      />
      <div className="space-y-2">
        {teams.map((team) => (
          <div key={team.id} className="flex items-center justify-between gap-3">
            <span>
              {team.name}{" "}
              <span className="text-sm text-muted-foreground">
                ({team.captainName})
              </span>
            </span>
            <Input
              type="number"
              min={1}
              className="w-20"
              value={ranks[team.id] || ""}
              onChange={(e) =>
                setRanks((prev) => ({ ...prev, [team.id]: Number(e.target.value) }))
              }
            />
          </div>
        ))}
      </div>
      <Button type="submit">Save results</Button>
    </form>
  )
}
