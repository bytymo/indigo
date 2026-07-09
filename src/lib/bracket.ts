import { randomUUID } from "crypto"
import type { BracketSide, BracketMatchStatus } from "@/generated/prisma/client"

/**
 * Fixed 4-team double-elimination template: 2 winners-bracket semis (1v4,
 * 2v3), a winners final, a losers-bracket round 1, a losers final, a grand
 * final, and a placeholder reset match (only activated if the
 * losers-bracket team wins the grand final). matchNumber is the stable
 * identity used by advanceBracket to route winners/losers — this shape
 * never varies, so it's hardcoded rather than generically derived.
 */
export function buildBracketMatches(
  tournamentGameId: string,
  seedTeamIds: [string, string, string, string]
) {
  const ids = {
    m1: randomUUID(),
    m2: randomUUID(),
    m3: randomUUID(),
    m4: randomUUID(),
    m5: randomUUID(),
    m6: randomUUID(),
    m7: randomUUID(),
  }
  const [seed1, seed2, seed3, seed4] = seedTeamIds

  const ready: BracketMatchStatus = "READY"
  const pending: BracketMatchStatus = "PENDING"

  return [
    {
      id: ids.m1,
      tournamentGameId,
      round: 1,
      matchNumber: 1,
      bracketSide: "WINNERS" as BracketSide,
      team1Id: seed1,
      team2Id: seed4,
      status: ready,
      nextMatchWinnerSlotId: ids.m3,
      nextMatchLoserSlotId: ids.m4,
    },
    {
      id: ids.m2,
      tournamentGameId,
      round: 1,
      matchNumber: 2,
      bracketSide: "WINNERS" as BracketSide,
      team1Id: seed2,
      team2Id: seed3,
      status: ready,
      nextMatchWinnerSlotId: ids.m3,
      nextMatchLoserSlotId: ids.m4,
    },
    {
      id: ids.m3,
      tournamentGameId,
      round: 2,
      matchNumber: 3,
      bracketSide: "WINNERS" as BracketSide,
      team1Id: null,
      team2Id: null,
      status: pending,
      nextMatchWinnerSlotId: ids.m6,
      nextMatchLoserSlotId: ids.m5,
    },
    {
      id: ids.m4,
      tournamentGameId,
      round: 2,
      matchNumber: 4,
      bracketSide: "LOSERS" as BracketSide,
      team1Id: null,
      team2Id: null,
      status: pending,
      nextMatchWinnerSlotId: ids.m5,
      nextMatchLoserSlotId: null,
    },
    {
      id: ids.m5,
      tournamentGameId,
      round: 3,
      matchNumber: 5,
      bracketSide: "LOSERS" as BracketSide,
      team1Id: null,
      team2Id: null,
      status: pending,
      nextMatchWinnerSlotId: ids.m6,
      nextMatchLoserSlotId: null,
    },
    {
      id: ids.m6,
      tournamentGameId,
      round: 4,
      matchNumber: 6,
      bracketSide: "GRAND_FINAL" as BracketSide,
      team1Id: null,
      team2Id: null,
      status: pending,
      nextMatchWinnerSlotId: null,
      nextMatchLoserSlotId: null,
    },
    {
      id: ids.m7,
      tournamentGameId,
      round: 5,
      matchNumber: 7,
      bracketSide: "RESET" as BracketSide,
      team1Id: null,
      team2Id: null,
      status: pending,
      nextMatchWinnerSlotId: null,
      nextMatchLoserSlotId: null,
    },
  ]
}

/**
 * Derives final 1st-4th team placements once the bracket is fully decided.
 * Returns null while anything is still pending — including while waiting
 * on the reset match (7), which only plays if the losers-bracket side
 * (team2) wins the grand final (6).
 */
export function computeBracketPlacements(
  matches: { matchNumber: number; status: string; team1Id: string | null; team2Id: string | null; winnerTeamId: string | null }[]
): { teamId: string; placement: number }[] | null {
  const byNumber = new Map(matches.map((m) => [m.matchNumber, m]))
  const m4 = byNumber.get(4)
  const m5 = byNumber.get(5)
  const m6 = byNumber.get(6)
  const m7 = byNumber.get(7)
  if (!m4 || !m5 || !m6 || !m7) return null
  if (m6.status !== "COMPLETE" || !m6.winnerTeamId || !m6.team1Id || !m6.team2Id) return null
  if (m4.status !== "COMPLETE" || !m4.winnerTeamId || !m4.team1Id || !m4.team2Id) return null
  if (m5.status !== "COMPLETE" || !m5.winnerTeamId || !m5.team1Id || !m5.team2Id) return null

  const resetNeeded = m6.winnerTeamId !== m6.team1Id
  if (resetNeeded && (m7.status !== "COMPLETE" || !m7.winnerTeamId || !m7.team1Id || !m7.team2Id)) {
    return null
  }

  const finalMatch = resetNeeded ? m7 : m6
  const first = finalMatch.winnerTeamId!
  const second = finalMatch.winnerTeamId === finalMatch.team1Id ? finalMatch.team2Id! : finalMatch.team1Id!
  const third = m5.winnerTeamId === m5.team1Id ? m5.team2Id! : m5.team1Id!
  const fourth = m4.winnerTeamId === m4.team1Id ? m4.team2Id! : m4.team1Id!

  return [
    { teamId: first, placement: 1 },
    { teamId: second, placement: 2 },
    { teamId: third, placement: 3 },
    { teamId: fourth, placement: 4 },
  ]
}

export const MATCH_LABELS: Record<number, string> = {
  1: "Winners semifinal 1",
  2: "Winners semifinal 2",
  3: "Winners final",
  4: "Losers round 1",
  5: "Losers final",
  6: "Grand final",
  7: "Bracket reset",
}
