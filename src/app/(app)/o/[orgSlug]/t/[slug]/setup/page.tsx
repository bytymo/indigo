import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { toDateInputValue } from "@/lib/dates"
import { TournamentGeneralForm } from "@/components/tournament-general-form"
import { TournamentGamesTab } from "@/components/tournament-games-tab"
import { TournamentScoringForm } from "@/components/tournament-scoring-form"
import type { ScoringConfig } from "@/lib/scoring"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { Card, CardContent } from "@/components/ui/card"

export default async function TournamentSetupPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; slug: string }>
  searchParams: Promise<{ error?: string; saved?: string }>
}) {
  const { orgSlug, slug } = await params
  const { error, saved } = await searchParams

  const result = await getTournamentByOrgAndSlug(orgSlug, slug)
  if (!result) {
    notFound()
  }
  const { tournament } = result

  await requireTournamentRole(tournament.id, ["ADMIN"])

  const days = await prisma.tournamentDay.findMany({
    where: { tournamentId: tournament.id },
    orderBy: { dayNumber: "asc" },
  })

  const scoringScheme = await prisma.scoringScheme.findUnique({
    where: { tournamentId: tournament.id },
  })

  return (
    <div className="space-y-6 px-4 py-8">
      <h2 className="text-lg font-medium">Setup</h2>

      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {saved && (
        <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Saved.
        </p>
      )}

      <Tabs defaultValue="general">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="games">Games</TabsTrigger>
          <TabsTrigger value="scoring">Scoring</TabsTrigger>
          <TabsTrigger value="phase">Phase</TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <TournamentGeneralForm
            tournamentId={tournament.id}
            name={tournament.name}
            accessCode={tournament.accessCode}
            draftOrderStyle={tournament.draftOrderStyle}
            signupStart={toDateInputValue(tournament.signupStart)}
            signupEnd={toDateInputValue(tournament.signupEnd)}
            draftDate={toDateInputValue(tournament.draftDate)}
            votingStart={toDateInputValue(tournament.votingStart)}
            votingEnd={toDateInputValue(tournament.votingEnd)}
            days={days.map((d) => ({ dayNumber: d.dayNumber, label: d.label }))}
          />
        </TabsContent>

        <TabsContent value="games">
          <TournamentGamesTab tournamentId={tournament.id} />
        </TabsContent>

        <TabsContent value="scoring">
          <TournamentScoringForm
            tournamentId={tournament.id}
            initialType={scoringScheme?.type ?? "LINEAR"}
            initialConfig={(scoringScheme?.config as ScoringConfig | null) ?? {}}
          />
        </TabsContent>

        <TabsContent value="phase">
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Coming soon.
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
