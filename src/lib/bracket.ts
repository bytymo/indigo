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

export const MATCH_LABELS: Record<number, string> = {
  1: "Winners semifinal 1",
  2: "Winners semifinal 2",
  3: "Winners final",
  4: "Losers round 1",
  5: "Losers final",
  6: "Grand final",
  7: "Bracket reset",
}
