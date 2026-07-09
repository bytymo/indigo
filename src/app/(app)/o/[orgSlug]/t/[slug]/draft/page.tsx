import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { CaptainsGameForm } from "@/components/captains-game-form"
import { DraftBoard } from "@/components/draft-board"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function DraftPage({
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

  const membership = await requireTournamentRole(tournament.id, [
    "ADMIN",
    "CAPTAIN",
    "PLAYER",
  ])

  const teams = await prisma.team.findMany({
    where: { tournamentId: tournament.id },
    include: { captain: { include: { user: true } }, captainsGameResult: true },
    orderBy: { name: "asc" },
  })

  const teamRows = teams.map((t) => ({
    id: t.id,
    name: t.name,
    captainName: t.captain?.user.name ?? t.captain?.user.username ?? "—",
    currentRank: t.captainsGameResult?.rank ?? null,
  }))

  const allRanked = teams.length > 0 && teams.every((t) => t.captainsGameResult)

  return (
    <div className="space-y-6 px-4 py-8">
      <h2 className="text-lg font-medium">Draft</h2>

      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {teams.length < 2 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Assign at least two captains from the Roster tab before running
            the Captain&apos;s Game.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Captain&apos;s Game results</CardTitle>
          </CardHeader>
          <CardContent>
            {membership.role === "ADMIN" ? (
              <CaptainsGameForm tournamentId={tournament.id} teams={teamRows} />
            ) : (
              <ul className="space-y-1 text-sm">
                {teamRows
                  .slice()
                  .sort((a, b) => (a.currentRank ?? 99) - (b.currentRank ?? 99))
                  .map((t) => (
                    <li key={t.id}>
                      {t.currentRank ?? "—"}. {t.name} ({t.captainName})
                    </li>
                  ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {allRanked && (
        <DraftBoard
          tournamentId={tournament.id}
          draftOrderStyle={tournament.draftOrderStyle}
          viewerMembership={membership}
        />
      )}
    </div>
  )
}
