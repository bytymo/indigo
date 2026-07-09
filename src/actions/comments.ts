"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"

export async function postGameComment(formData: FormData) {
  const gameSlotId = formData.get("gameSlotId") as string
  const body = (formData.get("body") as string | null)?.trim()

  if (!gameSlotId) {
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

  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: slot.tournamentGame.tournamentId },
    include: { organization: true },
  })
  const gamePath = `/o/${tournament.organization.slug}/t/${tournament.slug}/games/${gameSlotId}`

  if (!body) {
    redirect(`${gamePath}?error=${encodeURIComponent("Comment can't be empty")}`)
  }

  await prisma.gameComment.create({
    data: { gameSlotId, authorMembershipId: actor.id, body },
  })

  revalidatePath(gamePath)
}
