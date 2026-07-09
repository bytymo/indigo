"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"

export async function assignCaptain(formData: FormData) {
  const tournamentId = formData.get("tournamentId") as string
  const membershipId = formData.get("membershipId") as string
  const teamName = (formData.get("teamName") as string | null)?.trim()
  const teamColor = (formData.get("teamColor") as string | null)?.trim()

  if (!tournamentId) {
    redirect("/organizations")
  }

  await requireTournamentRole(tournamentId, ["ADMIN"])

  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  const rosterPath = `/o/${tournament.organization.slug}/t/${tournament.slug}/roster`

  if (!membershipId || !teamName) {
    redirect(`${rosterPath}?error=${encodeURIComponent("Team name is required")}`)
  }

  const targetMembership = await prisma.tournamentMembership.findUnique({
    where: { id: membershipId },
  })
  if (!targetMembership || targetMembership.tournamentId !== tournamentId) {
    redirect(`${rosterPath}?error=${encodeURIComponent("Player not found")}`)
  }

  await prisma.$transaction(async (tx) => {
    const team = await tx.team.create({
      data: {
        tournamentId,
        name: teamName,
        colorHex: teamColor || null,
        captainMembershipId: membershipId,
      },
    })

    await tx.tournamentMembership.update({
      where: { id: membershipId },
      data: { role: "CAPTAIN", teamId: team.id },
    })
  })

  revalidatePath(rosterPath)
}
