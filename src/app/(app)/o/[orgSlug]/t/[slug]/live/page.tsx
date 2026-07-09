import Link from "next/link"
import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function LivePage({
  params,
}: {
  params: Promise<{ orgSlug: string; slug: string }>
}) {
  const { orgSlug, slug } = await params

  const result = await getTournamentByOrgAndSlug(orgSlug, slug)
  if (!result) {
    notFound()
  }
  const { tournament } = result

  await requireTournamentRole(tournament.id, ["ADMIN", "CAPTAIN", "PLAYER"])

  const [teams, results, slots] = await Promise.all([
    prisma.team.findMany({ where: { tournamentId: tournament.id }, orderBy: { name: "asc" } }),
    prisma.gameResult.findMany({
      where: { gameSlot: { tournamentGame: { tournamentId: tournament.id } } },
      include: { player: true },
    }),
    prisma.gameSlot.findMany({
      where: { tournamentGame: { tournamentId: tournament.id } },
      include: {
        tournamentGame: { include: { game: true } },
        tournamentDay: true,
        _count: { select: { assignments: true, results: true } },
      },
      orderBy: [
        { tournamentDay: { dayNumber: "asc" } },
        { tournamentGame: { game: { title: "asc" } } },
      ],
    }),
  ])

  const pointsByTeam = new Map<string, number>()
  for (const r of results) {
    if (!r.player.teamId) continue
    pointsByTeam.set(r.player.teamId, (pointsByTeam.get(r.player.teamId) ?? 0) + r.points)
  }

  const standings = teams
    .map((team) => ({ team, points: pointsByTeam.get(team.id) ?? 0 }))
    .sort((a, b) => b.points - a.points)

  return (
    <div className="space-y-6 px-4 py-8">
      <h2 className="text-lg font-medium">Live standings</h2>

      <Card>
        <CardContent className="p-0">
          {standings.length === 0 ? (
            <p className="p-6 text-center text-muted-foreground">No teams yet.</p>
          ) : (
            <ul className="divide-y">
              {standings.map((s, i) => (
                <li key={s.team.id} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="w-5 text-sm text-muted-foreground">{i + 1}.</span>
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: s.team.colorHex ?? "#999" }}
                    />
                    <span className="font-medium">{s.team.name}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">{s.points} pts</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">Games</h3>
        {slots.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No game slots yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-2">
            {slots.map((slot) => {
              const complete =
                slot._count.assignments > 0 && slot._count.results === slot._count.assignments
              return (
                <Link key={slot.id} href={`/o/${orgSlug}/t/${slug}/games/${slot.id}`}>
                  <Card className="transition-colors hover:bg-muted/50">
                    <CardHeader className="flex-row items-center justify-between space-y-0 py-4">
                      <div>
                        <CardTitle className="text-base">
                          {slot.tournamentGame.game.title}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                          {slot.tournamentDay.label ?? `Day ${slot.tournamentDay.dayNumber}`}
                        </p>
                      </div>
                      <Badge variant={complete ? "default" : "secondary"}>
                        {slot._count.results}/{slot._count.assignments} entered
                      </Badge>
                    </CardHeader>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
