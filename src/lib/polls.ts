import { prisma } from "@/lib/db"

/**
 * The only reader of aggregated poll results — returns vote counts per
 * option, never joining back to voterMembershipId. Every UI surface that
 * shows results (including to admins) must go through this function so
 * anonymity holds regardless of who's looking.
 */
export async function getPollResults(pollId: string) {
  const options = await prisma.pollOption.findMany({
    where: { pollId },
    include: {
      tournamentGame: { include: { game: true } },
      _count: { select: { votes: true } },
    },
  })

  return options
    .map((o) => ({
      pollOptionId: o.id,
      tournamentGameId: o.tournamentGameId,
      title: o.tournamentGame.game.title,
      consoleTag: o.tournamentGame.game.consoleTag,
      voteCount: o._count.votes,
    }))
    .sort((a, b) => b.voteCount - a.voteCount)
}
