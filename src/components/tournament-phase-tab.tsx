import { prisma } from "@/lib/db"
import { advanceTournamentPhase } from "@/actions/phase"
import { PHASE_LABELS, PHASE_ORDER } from "@/lib/tournament-phase"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { TournamentPhase } from "@/generated/prisma/client"

export async function TournamentPhaseTab({
  tournamentId,
  currentPhase,
}: {
  tournamentId: string
  currentPhase: TournamentPhase
}) {
  const currentIndex = PHASE_ORDER.indexOf(currentPhase)
  const nextPhase = PHASE_ORDER[currentIndex + 1]
  const previousPhase = PHASE_ORDER[currentIndex - 1]

  const recentLogs = await prisma.auditLog.findMany({
    where: { tournamentId, action: "PHASE_TRANSITION" },
    orderBy: { createdAt: "desc" },
    take: 5,
  })

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-4 py-6">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Current phase:</span>
            <Badge>{PHASE_LABELS[currentPhase]}</Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            {previousPhase && (
              <form action={advanceTournamentPhase}>
                <input type="hidden" name="tournamentId" value={tournamentId} />
                <input type="hidden" name="direction" value="previous" />
                <Button type="submit" variant="outline">
                  Back to {PHASE_LABELS[previousPhase]}
                </Button>
              </form>
            )}
            {nextPhase && (
              <form action={advanceTournamentPhase}>
                <input type="hidden" name="tournamentId" value={tournamentId} />
                <input type="hidden" name="direction" value="next" />
                <Button type="submit">Advance to {PHASE_LABELS[nextPhase]}</Button>
              </form>
            )}
          </div>
        </CardContent>
      </Card>

      {recentLogs.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Recent phase changes</p>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {recentLogs.map((log) => {
              const before = log.before as { phase?: string } | null
              const after = log.after as { phase?: string } | null
              return (
                <li key={log.id}>
                  {before?.phase} → {after?.phase} ·{" "}
                  {log.createdAt.toLocaleString()}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
