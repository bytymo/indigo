"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import { PHASE_ORDER } from "@/lib/tournament-phase"

export async function advanceTournamentPhase(formData: FormData) {
  const tournamentId = formData.get("tournamentId") as string
  const direction = formData.get("direction") as "next" | "previous"

  if (!tournamentId) {
    redirect("/organizations")
  }

  const membership = await requireTournamentRole(tournamentId, ["ADMIN"])

  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  const setupPath = `/o/${tournament.organization.slug}/t/${tournament.slug}/setup`
  const overviewPath = `/o/${tournament.organization.slug}/t/${tournament.slug}`

  const currentIndex = PHASE_ORDER.indexOf(tournament.phase)
  const targetIndex = direction === "next" ? currentIndex + 1 : currentIndex - 1

  if (targetIndex < 0 || targetIndex >= PHASE_ORDER.length) {
    redirect(`${setupPath}?error=${encodeURIComponent("No phase in that direction")}`)
  }

  const newPhase = PHASE_ORDER[targetIndex]

  await prisma.$transaction([
    prisma.tournament.update({
      where: { id: tournamentId },
      data: { phase: newPhase },
    }),
    prisma.auditLog.create({
      data: {
        tournamentId,
        actorMembershipId: membership.id,
        action: "PHASE_TRANSITION",
        entityType: "Tournament",
        entityId: tournamentId,
        before: { phase: tournament.phase },
        after: { phase: newPhase },
      },
    }),
  ])

  revalidatePath(setupPath)
  revalidatePath(overviewPath)
}
