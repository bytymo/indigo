import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function PollDetailPage({
  params,
}: {
  params: Promise<{ orgSlug: string; slug: string; pollId: string }>
}) {
  const { orgSlug, slug, pollId } = await params

  const result = await getTournamentByOrgAndSlug(orgSlug, slug)
  if (!result) {
    notFound()
  }
  const { tournament } = result

  await requireTournamentRole(tournament.id, ["ADMIN", "CAPTAIN", "PLAYER"])

  const poll = await prisma.poll.findUnique({
    where: { id: pollId },
    include: { options: { include: { tournamentGame: { include: { game: true } } } } },
  })

  if (!poll || poll.tournamentId !== tournament.id) {
    notFound()
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12">
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>{poll.name}</CardTitle>
          <Badge>{poll.resultStatus}</Badge>
        </CardHeader>
        <CardContent className="space-y-2">
          {poll.purpose && <p className="text-muted-foreground">{poll.purpose}</p>}
          <ul className="text-sm">
            {poll.options.map((o) => (
              <li key={o.id}>{o.tournamentGame.game.title}</li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            Voting and results are coming next.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
