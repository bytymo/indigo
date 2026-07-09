import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { getPollResults } from "@/lib/polls"
import { openPoll, closePoll } from "@/actions/polls"
import { VoteForm } from "@/components/vote-form"
import { FinalizePollForm } from "@/components/finalize-poll-form"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function PollDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; slug: string; pollId: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { orgSlug, slug, pollId } = await params
  const { error } = await searchParams

  const result = await getTournamentByOrgAndSlug(orgSlug, slug)
  if (!result) {
    notFound()
  }
  const { tournament } = result

  const membership = await requireTournamentRole(tournament.id, ["ADMIN", "CAPTAIN", "PLAYER"])

  const poll = await prisma.poll.findUnique({
    where: { id: pollId },
    include: { options: { include: { tournamentGame: { include: { game: true } } } } },
  })

  if (!poll || poll.tournamentId !== tournament.id) {
    notFound()
  }

  const isAdmin = membership.role === "ADMIN"

  const myVotes =
    poll.resultStatus === "OPEN"
      ? await prisma.pollVote.findMany({
          where: { pollId: poll.id, voterMembershipId: membership.id },
          select: { pollOptionId: true },
        })
      : []
  const myVoteOptionIds = myVotes.map((v) => v.pollOptionId)

  const showResults = poll.resultStatus === "CLOSED" || poll.resultStatus === "FINALIZED"
  const results = showResults ? await getPollResults(poll.id) : []
  const showReadOnlyResults = showResults && !(isAdmin && poll.resultStatus === "CLOSED")

  const selectedGameIds =
    poll.resultStatus === "FINALIZED"
      ? new Set(
          (
            await prisma.tournamentGame.findMany({
              where: {
                id: { in: poll.options.map((o) => o.tournamentGameId) },
                status: "SELECTED",
              },
              select: { id: true },
            })
          ).map((g) => g.id)
        )
      : new Set<string>()

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12">
      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>{poll.name}</CardTitle>
          <Badge>{poll.resultStatus}</Badge>
        </CardHeader>
        <CardContent className="space-y-2">
          {poll.purpose && <p className="text-muted-foreground">{poll.purpose}</p>}

          {poll.resultStatus === "DRAFT" && (
            <>
              <ul className="text-sm">
                {poll.options.map((o) => (
                  <li key={o.id}>{o.tournamentGame.game.title}</li>
                ))}
              </ul>
              <p className="text-sm text-muted-foreground">Voting hasn&apos;t opened yet.</p>
            </>
          )}

          {poll.resultStatus === "OPEN" && (
            <VoteForm
              pollId={poll.id}
              maxVotesPerUser={poll.maxVotesPerUser}
              options={poll.options.map((o) => ({
                id: o.id,
                title: o.tournamentGame.game.title,
                consoleTag: o.tournamentGame.game.consoleTag,
              }))}
              initialSelectedIds={myVoteOptionIds}
            />
          )}

          {showReadOnlyResults && (
            <ul className="space-y-1 text-sm">
              {results.map((r, i) => (
                <li key={r.pollOptionId} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="text-muted-foreground">{i + 1}.</span>
                    {r.title}
                    {r.consoleTag && (
                      <span className="text-muted-foreground">({r.consoleTag})</span>
                    )}
                    {selectedGameIds.has(r.tournamentGameId) && (
                      <Badge variant="secondary">Winner</Badge>
                    )}
                  </span>
                  <span className="text-muted-foreground">
                    {r.voteCount} vote{r.voteCount === 1 ? "" : "s"}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {isAdmin && poll.resultStatus === "CLOSED" && (
            <div className="pt-2">
              <FinalizePollForm
                pollId={poll.id}
                results={results}
                numWinnersNeeded={poll.numWinnersNeeded}
              />
            </div>
          )}

          {isAdmin && (poll.resultStatus === "DRAFT" || poll.resultStatus === "OPEN") && (
            <div className="pt-2">
              {poll.resultStatus === "DRAFT" && (
                <form action={openPoll}>
                  <input type="hidden" name="pollId" value={poll.id} />
                  <Button type="submit" size="sm">
                    Open poll
                  </Button>
                </form>
              )}
              {poll.resultStatus === "OPEN" && (
                <form action={closePoll}>
                  <input type="hidden" name="pollId" value={poll.id} />
                  <Button type="submit" size="sm" variant="secondary">
                    Close poll
                  </Button>
                </form>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
