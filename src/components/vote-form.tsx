"use client"

import { useState } from "react"
import { castVote } from "@/actions/polls"
import { Button } from "@/components/ui/button"

type VoteOption = { id: string; title: string; consoleTag: string | null }

export function VoteForm({
  pollId,
  maxVotesPerUser,
  options,
  initialSelectedIds,
}: {
  pollId: string
  maxVotesPerUser: number
  options: VoteOption[]
  initialSelectedIds: string[]
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set(initialSelectedIds))

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else if (next.size < maxVotesPerUser) {
        next.add(id)
      }
      return next
    })
  }

  return (
    <form action={castVote} className="space-y-3">
      <input type="hidden" name="pollId" value={pollId} />
      <input type="hidden" name="pollOptionIds" value={JSON.stringify([...selected])} />

      <div className="space-y-2 rounded-md border p-3">
        {options.map((o) => {
          const checked = selected.has(o.id)
          return (
            <label key={o.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(o.id)}
                disabled={!checked && selected.size >= maxVotesPerUser}
                className="size-4"
              />
              {o.title}
              {o.consoleTag && (
                <span className="text-muted-foreground">({o.consoleTag})</span>
              )}
            </label>
          )
        })}
      </div>

      <p className="text-sm text-muted-foreground">
        {selected.size} / {maxVotesPerUser} selected
      </p>

      <Button type="submit" size="sm">
        Save my votes
      </Button>
    </form>
  )
}
