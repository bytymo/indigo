"use client"

import { useState } from "react"
import { Plus, X } from "lucide-react"
import { updateScoringScheme } from "@/actions/scoring"
import { computePoints, type ScoringConfig } from "@/lib/scoring"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { ScoringSchemeType } from "@/generated/prisma/client"

const TYPE_LABELS: Record<ScoringSchemeType, string> = {
  LINEAR: "Linear",
  WINNER_TAKE_ALL: "Winner-take-all",
  BONUS_PUNISHMENT: "Bonus/punishment",
  CUSTOM: "Custom",
}

function ordinal(n: number) {
  if (n === 1) return "1st"
  if (n === 2) return "2nd"
  if (n === 3) return "3rd"
  return `${n}th`
}

export function TournamentScoringForm({
  tournamentId,
  initialType,
  initialConfig,
}: {
  tournamentId: string
  initialType: ScoringSchemeType
  initialConfig: ScoringConfig
}) {
  const [type, setType] = useState<ScoringSchemeType>(initialType)
  const [winnerPoints, setWinnerPoints] = useState(initialConfig.winnerPoints ?? 1)
  const [tiers, setTiers] = useState<number[]>(initialConfig.tiers ?? [5, 3, 2, 0])

  const previewCount = 4
  const previewPoints = Array.from({ length: previewCount }, (_, i) =>
    computePoints({ type, config: { winnerPoints, tiers } }, i + 1, previewCount)
  )

  function updateTier(index: number, value: number) {
    setTiers((prev) => prev.map((t, i) => (i === index ? value : t)))
  }

  return (
    <form action={updateScoringScheme} className="space-y-6">
      <input type="hidden" name="tournamentId" value={tournamentId} />
      {(type === "BONUS_PUNISHMENT" || type === "CUSTOM") && (
        <input type="hidden" name="tiers" value={JSON.stringify(tiers)} />
      )}

      <div className="max-w-64 space-y-2">
        <Label htmlFor="type">Scoring type</Label>
        <Select
          name="type"
          value={type}
          onValueChange={(v) => setType(v as ScoringSchemeType)}
        >
          <SelectTrigger id="type" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {type === "LINEAR" && (
        <p className="text-sm text-muted-foreground">
          Descending by 1 from (participant count − 1) down to 0 — scales
          automatically to however many teams play a given game.
        </p>
      )}

      {type === "WINNER_TAKE_ALL" && (
        <div className="max-w-40 space-y-2">
          <Label htmlFor="winnerPoints">Points to 1st place</Label>
          <Input
            id="winnerPoints"
            name="winnerPoints"
            type="number"
            min={0}
            value={winnerPoints}
            onChange={(e) => setWinnerPoints(Number(e.target.value))}
          />
        </div>
      )}

      {(type === "BONUS_PUNISHMENT" || type === "CUSTOM") && (
        <div className="space-y-3">
          {type === "BONUS_PUNISHMENT" && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTiers([5, 3, 2, 0])}
              >
                5-3-2-0
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setTiers([5, 4, 3, 0])}
              >
                5-4-3-0
              </Button>
            </div>
          )}
          <Label>Points by placement</Label>
          <div className="space-y-2">
            {tiers.map((tier, index) => (
              <div key={index} className="flex items-center gap-2">
                <span className="w-12 text-sm text-muted-foreground">
                  {ordinal(index + 1)}
                </span>
                <Input
                  type="number"
                  className="max-w-24"
                  value={tier}
                  onChange={(e) => updateTier(index, Number(e.target.value))}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setTiers((prev) => prev.filter((_, i) => i !== index))}
                  aria-label="Remove placement"
                >
                  <X className="size-4" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setTiers((prev) => [...prev, 0])}
            >
              <Plus className="size-4" />
              Add placement
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Placements beyond this list get 0 points.
          </p>
        </div>
      )}

      <Card>
        <CardContent className="py-4">
          <p className="mb-3 text-sm font-medium">Preview (4 participants)</p>
          <div className="flex gap-6 text-sm">
            {previewPoints.map((points, i) => (
              <div key={i} className="text-center">
                <div className="text-muted-foreground">{ordinal(i + 1)}</div>
                <div className="text-lg font-semibold">{points}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Button type="submit">Save scoring rules</Button>
    </form>
  )
}
