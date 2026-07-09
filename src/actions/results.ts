"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import { canEditGameResult } from "@/lib/permissions"
import { computePoints } from "@/lib/scoring"

async function tournamentGamePath(tournamentId: string, gameSlotId: string) {
  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  return `/o/${tournament.organization.slug}/t/${tournament.slug}/games/${gameSlotId}`
}

export async function submitGameResult(formData: FormData) {
  const gameSlotId = formData.get("gameSlotId") as string
  const playerMembershipId = formData.get("playerMembershipId") as string
  const placementRaw = formData.get("placement") as string | null

  if (!gameSlotId || !playerMembershipId) {
    redirect("/organizations")
  }

  const slot = await prisma.gameSlot.findUniqueOrThrow({
    where: { id: gameSlotId },
    include: { tournamentGame: true },
  })
  const actor = await requireTournamentRole(slot.tournamentGame.tournamentId, [
    "ADMIN",
    "CAPTAIN",
    "PLAYER",
  ])
  const gamePath = await tournamentGamePath(slot.tournamentGame.tournamentId, gameSlotId)

  const allowed = await canEditGameResult(actor, gameSlotId, playerMembershipId)
  if (!allowed) {
    redirect(`${gamePath}?error=${encodeURIComponent("You can't edit that player's result")}`)
  }

  const placement = Number(placementRaw)
  if (!Number.isInteger(placement) || placement < 1) {
    redirect(`${gamePath}?error=${encodeURIComponent("Enter a valid placement (1 or higher)")}`)
  }

  const [scheme, participantCount] = await Promise.all([
    prisma.scoringScheme.findUnique({
      where: { tournamentId: slot.tournamentGame.tournamentId },
    }),
    prisma.gameAssignment.count({ where: { gameSlotId } }),
  ])

  if (!scheme) {
    redirect(
      `${gamePath}?error=${encodeURIComponent("No scoring scheme configured for this tournament")}`
    )
  }

  const points = computePoints(scheme, placement, participantCount)

  await prisma.gameResult.upsert({
    where: { gameSlotId_playerMembershipId: { gameSlotId, playerMembershipId } },
    create: { gameSlotId, playerMembershipId, placement, points, enteredById: actor.id },
    update: { placement, points, enteredById: actor.id },
  })

  revalidatePath(gamePath)
}
