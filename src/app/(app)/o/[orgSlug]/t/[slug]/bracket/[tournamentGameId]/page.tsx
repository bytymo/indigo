import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { generateBracket, recordBracketMatchWinner } from "@/actions/bracket"
import { MATCH_LABELS } from "@/lib/bracket"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Team } from "@/generated/prisma/client"

function TeamLabel({ team }: { team: Team | null }) {
  if (!team) {
    return <span className="text-muted-foreground">TBD</span>
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="size-2.5 rounded-full"
        style={{ backgroundColor: team.colorHex ?? "#999" }}
      />
      {team.name}
    </span>
  )
}

export default async function BracketPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; slug: string; tournamentGameId: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { orgSlug, slug, tournamentGameId } = await params
  const { error } = await searchParams

  const result = await getTournamentByOrgAndSlug(orgSlug, slug)
  if (!result) {
    notFound()
  }
  const { tournament } = result

  const membership = await requireTournamentRole(tournament.id, ["ADMIN", "CAPTAIN", "PLAYER"])
  const isAdmin = membership.role === "ADMIN"

  const tournamentGame = await prisma.tournamentGame.findUnique({
    where: { id: tournamentGameId },
    include: { game: true },
  })
  if (!tournamentGame || tournamentGame.tournamentId !== tournament.id) {
    notFound()
  }
  if (tournamentGame.format !== "BRACKET_4") {
    notFound()
  }

  const matches = await prisma.bracketMatch.findMany({
    where: { tournamentGameId },
    include: { team1: true, team2: true, winner: true },
    orderBy: { matchNumber: "asc" },
  })

  const visibleMatches = matches.filter((m) => m.matchNumber !== 7 || m.team1Id !== null)

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">{tournamentGame.game.title} — Bracket</h2>
        {isAdmin && matches.length === 0 && (
          <form action={generateBracket}>
            <input type="hidden" name="tournamentGameId" value={tournamentGameId} />
            <Button type="submit" size="sm">
              Generate bracket
            </Button>
          </form>
        )}
      </div>

      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {matches.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No bracket yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {visibleMatches.map((m) => {
            const canDecide =
              m.status === "READY" &&
              (isAdmin ||
                (membership.role === "CAPTAIN" &&
                  (membership.teamId === m.team1Id || membership.teamId === m.team2Id)))

            return (
              <Card key={m.id}>
                <CardHeader className="flex-row items-center justify-between space-y-0 py-4">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {MATCH_LABELS[m.matchNumber]}
                  </CardTitle>
                  <Badge variant={m.status === "COMPLETE" ? "default" : "secondary"}>
                    {m.status}
                  </Badge>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <TeamLabel team={m.team1} />
                    {m.winnerTeamId === m.team1Id && <Badge variant="outline">Winner</Badge>}
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <TeamLabel team={m.team2} />
                    {m.winnerTeamId === m.team2Id && <Badge variant="outline">Winner</Badge>}
                  </div>

                  {canDecide && m.team1Id && m.team2Id && (
                    <div className="flex gap-2 border-t pt-3">
                      <form action={recordBracketMatchWinner}>
                        <input type="hidden" name="matchId" value={m.id} />
                        <input type="hidden" name="winnerTeamId" value={m.team1Id} />
                        <Button type="submit" size="sm" variant="secondary">
                          {m.team1?.name} won
                        </Button>
                      </form>
                      <form action={recordBracketMatchWinner}>
                        <input type="hidden" name="matchId" value={m.id} />
                        <input type="hidden" name="winnerTeamId" value={m.team2Id} />
                        <Button type="submit" size="sm" variant="secondary">
                          {m.team2?.name} won
                        </Button>
                      </form>
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
