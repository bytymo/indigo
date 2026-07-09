"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import { getCurrentPickTeamId, getCurrentRound } from "@/lib/draft"

export async function recordCaptainsGameResults(formData: FormData) {
  const tournamentId = formData.get("tournamentId") as string
  if (!tournamentId) {
    redirect("/organizations")
  }

  await requireTournamentRole(tournamentId, ["ADMIN"])

  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  const draftPath = `/o/${tournament.organization.slug}/t/${tournament.slug}/draft`

  const ranksRaw = formData.get("ranks") as string | null
  let ranks: { teamId: string; rank: number }[] = []
  try {
    ranks = ranksRaw ? JSON.parse(ranksRaw) : []
  } catch {
    ranks = []
  }

  const teams = await prisma.team.findMany({ where: { tournamentId } })
  const teamIds = new Set(teams.map((t) => t.id))
  const validRanks = ranks.filter(
    (r) => teamIds.has(r.teamId) && Number.isFinite(r.rank) && r.rank > 0
  )

  if (validRanks.length !== teams.length) {
    redirect(
      `${draftPath}?error=${encodeURIComponent("Enter a rank for every team")}`
    )
  }

  const uniqueRanks = new Set(validRanks.map((r) => r.rank))
  if (uniqueRanks.size !== validRanks.length) {
    redirect(`${draftPath}?error=${encodeURIComponent("Ranks must be unique")}`)
  }

  await prisma.$transaction(
    validRanks.map(({ teamId, rank }) =>
      prisma.captainsGameResult.upsert({
        where: { teamId },
        update: { rank },
        create: { tournamentId, teamId, rank },
      })
    )
  )

  revalidatePath(draftPath)
}

export async function makeDraftPick(formData: FormData) {
  const tournamentId = formData.get("tournamentId") as string
  if (!tournamentId) {
    redirect("/organizations")
  }

  const actor = await requireTournamentRole(tournamentId, ["ADMIN", "CAPTAIN"])

  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  const draftPath = `/o/${tournament.organization.slug}/t/${tournament.slug}/draft`

  const playerMembershipId = formData.get("playerMembershipId") as string | null
  if (!playerMembershipId) {
    redirect(`${draftPath}?error=${encodeURIComponent("Pick a player")}`)
  }

  const captainsGameResults = await prisma.captainsGameResult.findMany({
    where: { tournamentId },
    orderBy: { rank: "asc" },
  })
  const baseOrder = captainsGameResults.map((r) => r.teamId)

  const picksMade = await prisma.draftPick.count({ where: { tournamentId } })
  const currentTeamId = getCurrentPickTeamId(baseOrder, picksMade, tournament.draftOrderStyle)

  if (!currentTeamId) {
    redirect(`${draftPath}?error=${encodeURIComponent("Draft order isn't set yet")}`)
  }

  if (actor.role === "CAPTAIN" && actor.teamId !== currentTeamId) {
    redirect(`${draftPath}?error=${encodeURIComponent("It's not your team's turn")}`)
  }

  const player = await prisma.tournamentMembership.findUnique({
    where: { id: playerMembershipId },
  })
  if (!player || player.tournamentId !== tournamentId) {
    redirect(`${draftPath}?error=${encodeURIComponent("Player not found")}`)
  }
  if (player.teamId) {
    redirect(`${draftPath}?error=${encodeURIComponent("That player is already on a team")}`)
  }

  const round = getCurrentRound(baseOrder, picksMade)
  const pickNumber = picksMade + 1

  await prisma.$transaction([
    prisma.draftPick.create({
      data: { tournamentId, teamId: currentTeamId, playerMembershipId, round, pickNumber },
    }),
    prisma.tournamentMembership.update({
      where: { id: playerMembershipId },
      data: { teamId: currentTeamId },
    }),
  ])

  revalidatePath(draftPath)
  revalidatePath(`/o/${tournament.organization.slug}/t/${tournament.slug}/roster`)
}
