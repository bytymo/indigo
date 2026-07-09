import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { CreatePollForm } from "@/components/create-poll-form"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function NewPollPage({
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

  await requireTournamentRole(tournament.id, ["ADMIN"])

  const tournamentGames = await prisma.tournamentGame.findMany({
    where: { tournamentId: tournament.id },
    include: { game: true },
    orderBy: { game: { title: "asc" } },
  })

  const games = tournamentGames.map((tg) => ({
    tournamentGameId: tg.id,
    title: tg.game.title,
    consoleTag: tg.game.consoleTag,
  }))

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle>New poll</CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <p className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <CreatePollForm tournamentId={tournament.id} games={games} />
        </CardContent>
      </Card>
    </div>
  )
}
