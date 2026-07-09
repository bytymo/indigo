import { prisma } from "@/lib/db"
import { makeDraftPick } from "@/actions/draft"
import { getCurrentPickTeamId, getCurrentRound } from "@/lib/draft"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { DraftOrderStyle, TournamentMembership } from "@/generated/prisma/client"

export async function DraftBoard({
  tournamentId,
  draftOrderStyle,
  viewerMembership,
}: {
  tournamentId: string
  draftOrderStyle: DraftOrderStyle
  viewerMembership: TournamentMembership
}) {
  const [captainsGameResults, teams, undraftedPlayers, picks] = await Promise.all([
    prisma.captainsGameResult.findMany({
      where: { tournamentId },
      orderBy: { rank: "asc" },
    }),
    prisma.team.findMany({ where: { tournamentId } }),
    prisma.tournamentMembership.findMany({
      where: { tournamentId, role: "PLAYER", teamId: null, status: "ACTIVE" },
      include: { user: true },
      orderBy: { joinedAt: "asc" },
    }),
    prisma.draftPick.findMany({
      where: { tournamentId },
      include: { team: true, player: { include: { user: true } } },
      orderBy: { pickNumber: "asc" },
    }),
  ])

  const teamById = new Map(teams.map((t) => [t.id, t]))
  const baseOrder = captainsGameResults.map((r) => r.teamId)
  const picksMade = picks.length
  const currentTeamId = getCurrentPickTeamId(baseOrder, picksMade, draftOrderStyle)
  const currentRound = getCurrentRound(baseOrder, picksMade)
  const currentTeam = currentTeamId ? teamById.get(currentTeamId) : null

  const draftComplete = !currentTeam || undraftedPlayers.length === 0
  const canPickNow =
    !!currentTeam &&
    (viewerMembership.role === "ADMIN" ||
      (viewerMembership.role === "CAPTAIN" && viewerMembership.teamId === currentTeamId))

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="py-4">
          {draftComplete ? (
            <p className="text-center font-medium">Draft complete.</p>
          ) : (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Round {currentRound} · Pick {picksMade + 1}
                </p>
                <p className="text-lg font-medium">
                  {currentTeam?.name}&apos;s turn
                </p>
              </div>
              {canPickNow && (
                <Badge>{viewerMembership.role === "ADMIN" ? "You can pick (admin)" : "Your pick"}</Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {!draftComplete && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">
            Available players ({undraftedPlayers.length})
          </h3>
          <Card>
            <CardContent className="divide-y py-0">
              {undraftedPlayers.map((p) => (
                <div key={p.id} className="flex items-center justify-between py-3">
                  <span>{p.user.name ?? p.user.username ?? "Unnamed"}</span>
                  {canPickNow && (
                    <form action={makeDraftPick}>
                      <input type="hidden" name="tournamentId" value={tournamentId} />
                      <input type="hidden" name="playerMembershipId" value={p.id} />
                      <Button type="submit" size="sm">
                        Draft
                      </Button>
                    </form>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {picks.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">Draft history</h3>
          <Card>
            <CardContent className="divide-y py-0">
              {picks.map((pick) => (
                <div key={pick.id} className="flex items-center justify-between py-3 text-sm">
                  <span className="text-muted-foreground">
                    R{pick.round} · #{pick.pickNumber}
                  </span>
                  <span>{pick.player.user.name ?? pick.player.user.username}</span>
                  <span className="font-medium">{pick.team.name}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
