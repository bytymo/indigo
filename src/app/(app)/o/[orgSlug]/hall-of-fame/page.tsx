import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireOrganizationRole } from "@/lib/auth"
import { PHASE_LABELS } from "@/lib/tournament-phase"
import { TeamBadge } from "@/components/team-badge"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

function displayName(user: { name: string | null; username: string | null }) {
  return user.name ?? user.username ?? "Unnamed"
}

export default async function HallOfFamePage({
  params,
}: {
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params

  const organization = await prisma.organization.findUnique({ where: { slug: orgSlug } })
  if (!organization) {
    notFound()
  }

  await requireOrganizationRole(organization.id, ["OWNER", "MEMBER"])

  const [tournaments, results, teams, substitutions] = await Promise.all([
    prisma.tournament.findMany({
      where: { organizationId: organization.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.gameResult.findMany({
      where: { gameSlot: { tournamentGame: { tournament: { organizationId: organization.id } } } },
      include: { player: { include: { user: true } } },
    }),
    prisma.team.findMany({ where: { tournament: { organizationId: organization.id } } }),
    prisma.gameAssignment.findMany({
      where: {
        isSubstitution: true,
        tournamentGame: { tournament: { organizationId: organization.id } },
      },
      include: {
        player: { include: { user: true } },
        substituteFor: { include: { user: true } },
        tournamentGame: { include: { game: true, tournament: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ])

  const teamById = new Map(teams.map((t) => [t.id, t]))

  const standingsByTournament = new Map<string, Map<string, number>>()
  const careerByUser = new Map<
    string,
    { name: string; totalPoints: number; tournamentIds: Set<string>; bestPlacement: number }
  >()

  for (const r of results) {
    const tournamentId = r.player.tournamentId

    if (r.player.teamId) {
      const inner = standingsByTournament.get(tournamentId) ?? new Map<string, number>()
      inner.set(r.player.teamId, (inner.get(r.player.teamId) ?? 0) + r.points)
      standingsByTournament.set(tournamentId, inner)
    }

    const userId = r.player.userId
    const career = careerByUser.get(userId) ?? {
      name: displayName(r.player.user),
      totalPoints: 0,
      tournamentIds: new Set<string>(),
      bestPlacement: Infinity,
    }
    career.totalPoints += r.points
    career.tournamentIds.add(tournamentId)
    career.bestPlacement = Math.min(career.bestPlacement, r.placement)
    careerByUser.set(userId, career)
  }

  const leaderboard = [...careerByUser.values()].sort((a, b) => b.totalPoints - a.totalPoints)

  const winnerByTournament = new Map<string, { teamId: string; points: number } | null>()
  for (const t of tournaments) {
    const standings = standingsByTournament.get(t.id)
    if (!standings || standings.size === 0) {
      winnerByTournament.set(t.id, null)
      continue
    }
    const [teamId, points] = [...standings.entries()].sort((a, b) => b[1] - a[1])[0]
    winnerByTournament.set(t.id, { teamId, points })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Hall of Fame</h1>
        <p className="text-muted-foreground">{organization.name}</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Career leaderboard</h2>
        <Card>
          <CardContent className="p-0">
            {leaderboard.length === 0 ? (
              <p className="p-6 text-center text-muted-foreground">
                No results yet — play some games.
              </p>
            ) : (
              <ul className="divide-y">
                {leaderboard.map((entry, i) => (
                  <li
                    key={entry.name + i}
                    className="flex items-center justify-between px-4 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-muted-foreground">{i + 1}.</span>
                      <span className="font-medium">{entry.name}</span>
                      <span className="text-muted-foreground">
                        {entry.tournamentIds.size} tournament
                        {entry.tournamentIds.size === 1 ? "" : "s"}
                      </span>
                    </div>
                    <span className="text-muted-foreground">
                      {entry.totalPoints} pts · best #{entry.bestPlacement}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Tournaments</h2>
        {tournaments.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No tournaments yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-2">
            {tournaments.map((t) => {
              const winner = winnerByTournament.get(t.id)
              const winnerTeam = winner ? teamById.get(winner.teamId) : undefined
              return (
                <Card key={t.id}>
                  <CardHeader className="flex-row items-center justify-between space-y-0 py-4">
                    <div>
                      <CardTitle className="text-base">{t.name}</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {PHASE_LABELS[t.phase] ?? t.phase}
                      </p>
                    </div>
                    {winnerTeam ? (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">Leading:</span>
                        <TeamBadge team={winnerTeam} className="font-medium" />
                      </div>
                    ) : (
                      <Badge variant="secondary">No results yet</Badge>
                    )}
                  </CardHeader>
                </Card>
              )
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Substitutions</h2>
        {substitutions.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No substitutions on record.
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="divide-y py-0">
              {substitutions.map((s) => (
                <div key={s.id} className="py-3 text-sm">
                  <span className="font-medium">{displayName(s.player.user)}</span>
                  {" subbed in for "}
                  <span className="font-medium">
                    {s.substituteFor ? displayName(s.substituteFor.user) : "someone"}
                  </span>
                  {" — "}
                  {s.tournamentGame.game.title}
                  <span className="text-muted-foreground">
                    {" "}
                    ({s.tournamentGame.tournament.name})
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  )
}
