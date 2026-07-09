import Link from "next/link"
import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  OPEN: "Open",
  CLOSED: "Closed",
  FINALIZED: "Finalized",
}

export default async function PollsPage({
  params,
}: {
  params: Promise<{ orgSlug: string; slug: string }>
}) {
  const { orgSlug, slug } = await params

  const result = await getTournamentByOrgAndSlug(orgSlug, slug)
  if (!result) {
    notFound()
  }
  const { tournament, organization } = result

  const membership = await requireTournamentRole(tournament.id, [
    "ADMIN",
    "CAPTAIN",
    "PLAYER",
  ])

  const polls = await prisma.poll.findMany({
    where: {
      tournamentId: tournament.id,
      ...(membership.role === "ADMIN" ? {} : { resultStatus: { not: "DRAFT" } }),
    },
    include: { _count: { select: { options: true } } },
    orderBy: { createdAt: "desc" },
  })

  return (
    <div className="space-y-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Voting</h2>
        {membership.role === "ADMIN" && (
          <Button asChild size="sm">
            <Link href={`/o/${organization.slug}/t/${tournament.slug}/vote/new`}>
              New poll
            </Link>
          </Button>
        )}
      </div>

      {polls.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No polls yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {polls.map((poll) => (
            <Link
              key={poll.id}
              href={`/o/${organization.slug}/t/${tournament.slug}/vote/${poll.id}`}
            >
              <Card className="transition-colors hover:bg-muted/50">
                <CardHeader className="flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-base">{poll.name}</CardTitle>
                  <Badge variant={poll.resultStatus === "OPEN" ? "default" : "secondary"}>
                    {STATUS_LABELS[poll.resultStatus] ?? poll.resultStatus}
                  </Badge>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
