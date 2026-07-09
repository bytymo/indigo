"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import { buildBracketMatches, computeBracketPlacements } from "@/lib/bracket"
import { computePoints } from "@/lib/scoring"
import type { Prisma, BracketMatch } from "@/generated/prisma/client"

async function tournamentBracketPath(tournamentId: string, tournamentGameId: string) {
  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  return `/o/${tournament.organization.slug}/t/${tournament.slug}/bracket/${tournamentGameId}`
}

export async function generateBracket(formData: FormData) {
  const tournamentGameId = formData.get("tournamentGameId") as string
  if (!tournamentGameId) {
    redirect("/organizations")
  }

  const tg = await prisma.tournamentGame.findUniqueOrThrow({ where: { id: tournamentGameId } })
  await requireTournamentRole(tg.tournamentId, ["ADMIN"])
  const bracketPath = await tournamentBracketPath(tg.tournamentId, tournamentGameId)

  if (tg.format !== "BRACKET_4") {
    redirect(`${bracketPath}?error=${encodeURIComponent("This game isn't a 4-team bracket")}`)
  }

  const existing = await prisma.bracketMatch.findFirst({ where: { tournamentGameId } })
  if (existing) {
    redirect(`${bracketPath}?error=${encodeURIComponent("Bracket already generated")}`)
  }

  const teams = await prisma.team.findMany({ where: { tournamentId: tg.tournamentId } })
  if (teams.length !== 4) {
    redirect(
      `${bracketPath}?error=${encodeURIComponent(
        `A 4-team bracket needs exactly 4 teams (found ${teams.length})`
      )}`
    )
  }

  const results = await prisma.gameResult.findMany({
    where: { gameSlot: { tournamentGame: { tournamentId: tg.tournamentId } } },
    include: { player: true },
  })
  const pointsByTeam = new Map<string, number>()
  for (const r of results) {
    if (!r.player.teamId) continue
    pointsByTeam.set(r.player.teamId, (pointsByTeam.get(r.player.teamId) ?? 0) + r.points)
  }

  const seeded = [...teams].sort((a, b) => {
    const diff = (pointsByTeam.get(b.id) ?? 0) - (pointsByTeam.get(a.id) ?? 0)
    return diff !== 0 ? diff : a.name.localeCompare(b.name)
  })
  const seedTeamIds = seeded.map((t) => t.id) as [string, string, string, string]

  const matches = buildBracketMatches(tournamentGameId, seedTeamIds)
  await prisma.bracketMatch.createMany({ data: matches })

  revalidatePath(bracketPath)
}

async function fillNextSlot(
  tx: Prisma.TransactionClient,
  nextMatchId: string,
  teamId: string
) {
  const next = await tx.bracketMatch.findUniqueOrThrow({ where: { id: nextMatchId } })
  const fillingTeam1 = next.team1Id === null
  const team1Id = fillingTeam1 ? teamId : next.team1Id
  const team2Id = fillingTeam1 ? next.team2Id : teamId

  await tx.bracketMatch.update({
    where: { id: nextMatchId },
    data: {
      team1Id,
      team2Id,
      status: team1Id && team2Id ? "READY" : next.status,
    },
  })
}

async function advanceBracket(
  tx: Prisma.TransactionClient,
  match: BracketMatch,
  winnerTeamId: string,
  loserTeamId: string
) {
  if (match.matchNumber === 6) {
    if (winnerTeamId === match.team1Id) {
      return
    }
    const resetMatch = await tx.bracketMatch.findFirstOrThrow({
      where: { tournamentGameId: match.tournamentGameId, matchNumber: 7 },
    })
    await tx.bracketMatch.update({
      where: { id: resetMatch.id },
      data: { team1Id: match.team1Id, team2Id: match.team2Id, status: "READY" },
    })
    return
  }

  if (match.matchNumber === 7) {
    return
  }

  if (match.nextMatchWinnerSlotId) {
    await fillNextSlot(tx, match.nextMatchWinnerSlotId, winnerTeamId)
  }
  if (match.nextMatchLoserSlotId) {
    await fillNextSlot(tx, match.nextMatchLoserSlotId, loserTeamId)
  }
}

/**
 * Once the bracket is fully decided, writes final 1st-4th placements as
 * ordinary GameResult rows (per decision #10) so they flow into the same
 * standings as placement games. Bracket matches aren't wired to a specific
 * GameSlot/day (out of scope for this pass — see project notes), so results
 * land on the tournament's last day's slot for this game, creating it if
 * it doesn't exist yet. Attributed to each team's captain since bracket
 * matches don't track an individual per-match representative.
 */
async function recordFinalPlacements(
  tx: Prisma.TransactionClient,
  tournamentGameId: string,
  enteredById: string
) {
  const matches = await tx.bracketMatch.findMany({ where: { tournamentGameId } })
  const placements = computeBracketPlacements(matches)
  if (!placements) {
    return
  }

  const tg = await tx.tournamentGame.findUniqueOrThrow({ where: { id: tournamentGameId } })
  const scheme = await tx.scoringScheme.findUnique({ where: { tournamentId: tg.tournamentId } })
  if (!scheme) {
    return
  }

  const lastDay = await tx.tournamentDay.findFirst({
    where: { tournamentId: tg.tournamentId },
    orderBy: { dayNumber: "desc" },
  })
  if (!lastDay) {
    return
  }

  let slot = await tx.gameSlot.findUnique({
    where: { tournamentGameId_tournamentDayId: { tournamentGameId, tournamentDayId: lastDay.id } },
  })
  if (!slot) {
    slot = await tx.gameSlot.create({ data: { tournamentGameId, tournamentDayId: lastDay.id } })
  }

  const teams = await tx.team.findMany({
    where: { id: { in: placements.map((p) => p.teamId) } },
  })
  const captainByTeam = new Map(teams.map((t) => [t.id, t.captainMembershipId]))

  for (const { teamId, placement } of placements) {
    const captainMembershipId = captainByTeam.get(teamId)
    if (!captainMembershipId) continue

    const points = computePoints(scheme, placement, 4)
    await tx.gameResult.upsert({
      where: {
        gameSlotId_playerMembershipId: { gameSlotId: slot.id, playerMembershipId: captainMembershipId },
      },
      create: { gameSlotId: slot.id, playerMembershipId: captainMembershipId, placement, points, enteredById },
      update: { placement, points, enteredById },
    })
  }
}

export async function recordBracketMatchWinner(formData: FormData) {
  const matchId = formData.get("matchId") as string
  const winnerTeamId = formData.get("winnerTeamId") as string
  if (!matchId || !winnerTeamId) {
    redirect("/organizations")
  }

  const match = await prisma.bracketMatch.findUniqueOrThrow({
    where: { id: matchId },
    include: { tournamentGame: true },
  })
  const actor = await requireTournamentRole(match.tournamentGame.tournamentId, [
    "ADMIN",
    "CAPTAIN",
    "PLAYER",
  ])
  const bracketPath = await tournamentBracketPath(
    match.tournamentGame.tournamentId,
    match.tournamentGameId
  )

  const isParticipantCaptain =
    actor.role === "CAPTAIN" && (actor.teamId === match.team1Id || actor.teamId === match.team2Id)
  if (actor.role !== "ADMIN" && !isParticipantCaptain) {
    redirect(
      `${bracketPath}?error=${encodeURIComponent(
        "Only an admin or a competing team's captain can record this match"
      )}`
    )
  }

  if (match.status === "COMPLETE") {
    redirect(`${bracketPath}?error=${encodeURIComponent("This match is already decided")}`)
  }
  if (!match.team1Id || !match.team2Id) {
    redirect(`${bracketPath}?error=${encodeURIComponent("Both teams aren't set for this match yet")}`)
  }
  if (winnerTeamId !== match.team1Id && winnerTeamId !== match.team2Id) {
    redirect(`${bracketPath}?error=${encodeURIComponent("Invalid winner for this match")}`)
  }

  const loserTeamId = winnerTeamId === match.team1Id ? match.team2Id : match.team1Id

  await prisma.$transaction(async (tx) => {
    await tx.bracketMatch.update({
      where: { id: matchId },
      data: { winnerTeamId, status: "COMPLETE" },
    })
    await advanceBracket(tx, match, winnerTeamId, loserTeamId)
    await recordFinalPlacements(tx, match.tournamentGameId, actor.id)
  })

  revalidatePath(bracketPath)
}
