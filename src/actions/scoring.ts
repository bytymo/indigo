"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import type { ScoringConfig } from "@/lib/scoring"
import type { ScoringSchemeType } from "@/generated/prisma/client"

export async function updateScoringScheme(formData: FormData) {
  const tournamentId = formData.get("tournamentId") as string
  if (!tournamentId) {
    redirect("/organizations")
  }

  await requireTournamentRole(tournamentId, ["ADMIN"])

  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  const setupPath = `/o/${tournament.organization.slug}/t/${tournament.slug}/setup`

  const type = formData.get("type") as ScoringSchemeType
  let config: ScoringConfig = {}

  if (type === "WINNER_TAKE_ALL") {
    const winnerPoints = Number(formData.get("winnerPoints"))
    config = { winnerPoints: Number.isFinite(winnerPoints) ? winnerPoints : 1 }
  } else if (type === "BONUS_PUNISHMENT" || type === "CUSTOM") {
    const tiersRaw = formData.get("tiers") as string | null
    try {
      const parsed = tiersRaw ? JSON.parse(tiersRaw) : []
      config = {
        tiers: parsed.map((n: unknown) => Number(n)).filter((n: number) => Number.isFinite(n)),
      }
    } catch {
      config = { tiers: [] }
    }
  }

  await prisma.scoringScheme.upsert({
    where: { tournamentId },
    create: { tournamentId, type, config },
    update: { type, config },
  })

  revalidatePath(setupPath)
}
