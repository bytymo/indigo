"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import { canAssignPlayer } from "@/lib/permissions"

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

export async function updateTeamBranding(formData: FormData) {
  const teamId = formData.get("teamId") as string
  if (!teamId) {
    redirect("/organizations")
  }

  const team = await prisma.team.findUniqueOrThrow({ where: { id: teamId } })
  const actor = await requireTournamentRole(team.tournamentId, ["ADMIN", "CAPTAIN"])

  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: team.tournamentId },
    include: { organization: true },
  })
  const rosterPath = `/o/${tournament.organization.slug}/t/${tournament.slug}/roster`

  if (!canAssignPlayer(actor, teamId)) {
    redirect(
      `${rosterPath}?error=${encodeURIComponent("You can only edit your own team's branding")}`
    )
  }

  const colorHex = (formData.get("colorHex") as string | null)?.trim()
  const logoUrl = (formData.get("logoUrl") as string | null)?.trim()

  await prisma.team.update({
    where: { id: teamId },
    data: { colorHex: colorHex || null, logoUrl: logoUrl || null },
  })

  revalidatePath(rosterPath)
}
