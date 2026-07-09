"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"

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
