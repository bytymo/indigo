import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { createConfidenceSurvey, submitConfidenceResponses } from "@/actions/confidence"
import { canAssignPlayer } from "@/lib/permissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

function displayName(user: { name: string | null; username: string | null }) {
  return user.name ?? user.username ?? "Unnamed"
}

export default async function ConfidencePage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; slug: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { orgSlug, slug } = await params
  const { error } = await searchParams

  const result = await getTournamentByOrgAndSlug(orgSlug, slug)
  if (!result) {
    notFound()
  }
  const { tournament } = result

  const membership = await requireTournamentRole(tournament.id, ["ADMIN", "CAPTAIN", "PLAYER"])

  const selectedGames = await prisma.tournamentGame.findMany({
    where: { tournamentId: tournament.id, status: "SELECTED" },
    include: { game: true },
    orderBy: { game: { title: "asc" } },
  })

  const teams = await prisma.team.findMany({
    where: {
      tournamentId: tournament.id,
      ...(membership.role === "ADMIN" ? {} : { id: membership.teamId ?? "__none__" }),
    },
    include: {
      members: { include: { user: true } },
      confidenceSurveys: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { responses: true },
      },
    },
    orderBy: { name: "asc" },
  })

  return (
    <div className="space-y-6 px-4 py-8">
      <h2 className="text-lg font-medium">Confidence surveys</h2>

      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {selectedGames.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No selected games yet — confidence surveys open up once games are chosen in Vote.
          </CardContent>
        </Card>
      )}

      {teams.length === 0 && selectedGames.length > 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            You&apos;re not on a team yet.
          </CardContent>
        </Card>
      )}

      {selectedGames.length > 0 &&
        teams.map((team) => {
          const canManage = canAssignPlayer(membership, team.id)
          const survey = team.confidenceSurveys[0]
          const isOwnTeam = membership.teamId === team.id

          return (
            <Card key={team.id}>
              <CardHeader>
                <CardTitle className="text-base">{team.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!survey ? (
                  canManage ? (
                    <form action={createConfidenceSurvey}>
                      <input type="hidden" name="teamId" value={team.id} />
                      <Button type="submit" size="sm">
                        Start confidence survey
                      </Button>
                    </form>
                  ) : (
                    <p className="text-sm text-muted-foreground">No survey yet.</p>
                  )
                ) : (
                  <>
                    {isOwnTeam && (
                      <form action={submitConfidenceResponses} className="space-y-3">
                        <input type="hidden" name="surveyId" value={survey.id} />
                        {selectedGames.map((g) => {
                          const myResponse = survey.responses.find(
                            (r) =>
                              r.playerMembershipId === membership.id &&
                              r.tournamentGameId === g.id
                          )
                          return (
                            <div
                              key={g.id}
                              className="flex items-center justify-between gap-2 text-sm"
                            >
                              <label htmlFor={`score_${g.id}`}>{g.game.title}</label>
                              <input
                                id={`score_${g.id}`}
                                type="number"
                                name={`score_${g.id}`}
                                min={1}
                                max={5}
                                defaultValue={myResponse?.score ?? ""}
                                className="w-16 rounded-md border bg-background px-2 py-1 text-sm"
                              />
                            </div>
                          )
                        })}
                        <p className="text-xs text-muted-foreground">
                          1 = not confident, 5 = very confident
                        </p>
                        <Button type="submit" size="sm">
                          Save my confidence
                        </Button>
                      </form>
                    )}

                    {canManage && (
                      <div className="space-y-3 border-t pt-4">
                        <h4 className="text-sm font-medium text-muted-foreground">
                          Team responses
                        </h4>
                        {selectedGames.map((g) => (
                          <div key={g.id}>
                            <p className="text-sm font-medium">{g.game.title}</p>
                            <ul className="text-sm text-muted-foreground">
                              {team.members.map((m) => {
                                const r = survey.responses.find(
                                  (res) =>
                                    res.playerMembershipId === m.id &&
                                    res.tournamentGameId === g.id
                                )
                                return (
                                  <li key={m.id}>
                                    {displayName(m.user)}: {r ? r.score : "—"}
                                  </li>
                                )
                              })}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          )
        })}
    </div>
  )
}
