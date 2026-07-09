import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const PHASE_LABELS: Record<string, string> = {
  SETUP: "Setup",
  SIGNUP_DRAFT: "Signup & Draft",
  VOTING: "Game Voting",
  ASSIGNMENTS: "Assignments",
  LIVE: "Live",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
}

export default async function TournamentOverviewPage({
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

  return (
    <div className="space-y-6 px-4 py-8">
      <Badge>{PHASE_LABELS[tournament.phase] ?? tournament.phase}</Badge>

      {tournament.phase === "SETUP" && (
        <Card>
          <CardHeader>
            <CardTitle>Getting set up</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground">
            This tournament is still being configured. Once setup is
            complete, an admin can open signup from the Setup tab.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
