"use client"

import { useState } from "react"
import { createPoll } from "@/actions/polls"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"

type GameOption = { tournamentGameId: string; title: string; consoleTag: string | null }

export function CreatePollForm({
  tournamentId,
  games,
}: {
  tournamentId: string
  games: GameOption[]
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [anonymous, setAnonymous] = useState(true)

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <form action={createPoll} className="space-y-6">
      <input type="hidden" name="tournamentId" value={tournamentId} />
      <input type="hidden" name="tournamentGameIds" value={JSON.stringify([...selected])} />
      <input type="hidden" name="anonymous" value={anonymous ? "on" : ""} />

      <div className="space-y-2">
        <Label htmlFor="name">Poll name</Label>
        <Input id="name" name="name" required placeholder="e.g. Keep last tourney's games?" />
      </div>

      <div className="space-y-2">
        <Label htmlFor="purpose">Purpose (optional)</Label>
        <Textarea
          id="purpose"
          name="purpose"
          placeholder="What is this poll deciding?"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="startAt">Opens</Label>
          <Input id="startAt" name="startAt" type="date" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="endAt">Closes</Label>
          <Input id="endAt" name="endAt" type="date" required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="maxVotesPerUser">Max votes per player</Label>
          <Input
            id="maxVotesPerUser"
            name="maxVotesPerUser"
            type="number"
            min={1}
            defaultValue={1}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="numWinnersNeeded">Winners needed (optional)</Label>
          <Input id="numWinnersNeeded" name="numWinnersNeeded" type="number" min={1} />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Switch id="anonymous-toggle" checked={anonymous} onCheckedChange={setAnonymous} />
        <Label htmlFor="anonymous-toggle">Anonymous votes</Label>
      </div>

      <div className="space-y-2">
        <Label>Games</Label>
        <div className="space-y-2 rounded-md border p-3">
          {games.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No eligible games yet — add some from Setup &gt; Games first.
            </p>
          ) : (
            games.map((g) => (
              <label
                key={g.tournamentGameId}
                className="flex items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  checked={selected.has(g.tournamentGameId)}
                  onChange={() => toggle(g.tournamentGameId)}
                  className="size-4"
                />
                {g.title}
                {g.consoleTag && (
                  <span className="text-muted-foreground">({g.consoleTag})</span>
                )}
              </label>
            ))
          )}
        </div>
      </div>

      <Button type="submit">Create poll</Button>
    </form>
  )
}
