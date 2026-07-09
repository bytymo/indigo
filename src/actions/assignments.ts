"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import { canAssignPlayer } from "@/lib/permissions"

async function tournamentAssignmentsPath(tournamentId: string) {
  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  return `/o/${tournament.organization.slug}/t/${tournament.slug}/assignments`
}

export async function generateGameSlots(formData: FormData) {
  const tournamentId = formData.get("tournamentId") as string
  if (!tournamentId) {
    redirect("/organizations")
  }

  const actor = await requireTournamentRole(tournamentId, ["ADMIN"])
  const assignmentsPath = await tournamentAssignmentsPath(tournamentId)

  const [selectedGames, days] = await Promise.all([
    prisma.tournamentGame.findMany({
      where: { tournamentId, status: "SELECTED" },
      select: { id: true },
    }),
    prisma.tournamentDay.findMany({
      where: { tournamentId },
      select: { id: true },
    }),
  ])

  if (selectedGames.length === 0 || days.length === 0) {
    redirect(
      `${assignmentsPath}?error=${encodeURIComponent(
        "Need at least one selected game and one tournament day before generating slots"
      )}`
    )
  }

  const pairs = selectedGames.flatMap((g) =>
    days.map((d) => ({ tournamentGameId: g.id, tournamentDayId: d.id }))
  )

  await prisma.$transaction(async (tx) => {
    const created = await tx.gameSlot.createMany({
      data: pairs,
      skipDuplicates: true,
    })
    await tx.auditLog.create({
      data: {
        tournamentId,
        actorMembershipId: actor.id,
        action: "GAME_SLOTS_GENERATED",
        entityType: "Tournament",
        entityId: tournamentId,
        after: { attempted: pairs.length, created: created.count },
      },
    })
  })

  revalidatePath(assignmentsPath)
}

export async function setSlotAssignment(formData: FormData) {
  const gameSlotId = formData.get("gameSlotId") as string
  const teamId = formData.get("teamId") as string
  const playerMembershipId = (formData.get("playerMembershipId") as string | null) || null

  if (!gameSlotId || !teamId) {
    redirect("/organizations")
  }

  const slot = await prisma.gameSlot.findUniqueOrThrow({
    where: { id: gameSlotId },
    include: { tournamentGame: true },
  })
  const actor = await requireTournamentRole(slot.tournamentGame.tournamentId, [
    "ADMIN",
    "CAPTAIN",
  ])
  const assignmentsPath = await tournamentAssignmentsPath(slot.tournamentGame.tournamentId)

  if (!canAssignPlayer(actor, teamId)) {
    redirect(
      `${assignmentsPath}?error=${encodeURIComponent(
        "You can only assign players on your own team"
      )}`
    )
  }

  if (playerMembershipId) {
    const player = await prisma.tournamentMembership.findUnique({
      where: { id: playerMembershipId },
    })
    if (
      !player ||
      player.tournamentId !== slot.tournamentGame.tournamentId ||
      player.teamId !== teamId
    ) {
      redirect(`${assignmentsPath}?error=${encodeURIComponent("Player is not on that team")}`)
    }

    const otherInstance = await prisma.gameAssignment.findFirst({
      where: {
        tournamentGameId: slot.tournamentGameId,
        playerMembershipId,
        gameSlotId: { not: gameSlotId },
      },
      include: { gameSlot: { include: { tournamentDay: true } } },
    })
    if (otherInstance) {
      const dayLabel =
        otherInstance.gameSlot.tournamentDay.label ??
        `day ${otherInstance.gameSlot.tournamentDay.dayNumber}`
      redirect(
        `${assignmentsPath}?error=${encodeURIComponent(
          `That player is already assigned to this game on ${dayLabel} — pick someone else for this slot`
        )}`
      )
    }
  }

  await prisma.$transaction([
    prisma.gameAssignment.deleteMany({
      where: { gameSlotId, teamId },
    }),
    ...(playerMembershipId
      ? [
          prisma.gameAssignment.create({
            data: {
              gameSlotId,
              tournamentGameId: slot.tournamentGameId,
              teamId,
              playerMembershipId,
              assignedById: actor.id,
            },
          }),
        ]
      : []),
  ])

  revalidatePath(assignmentsPath)
}
