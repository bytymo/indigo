"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"

async function tournamentVotePath(tournamentId: string) {
  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  return {
    votePath: `/o/${tournament.organization.slug}/t/${tournament.slug}/vote`,
  }
}

export async function createPoll(formData: FormData) {
  const tournamentId = formData.get("tournamentId") as string
  if (!tournamentId) {
    redirect("/organizations")
  }

  const actor = await requireTournamentRole(tournamentId, ["ADMIN"])
  const { votePath } = await tournamentVotePath(tournamentId)

  const name = (formData.get("name") as string | null)?.trim()
  const purpose = (formData.get("purpose") as string | null)?.trim()
  const maxVotesPerUser = Number(formData.get("maxVotesPerUser")) || 1
  const anonymous = formData.get("anonymous") === "on"
  const startAt = formData.get("startAt") as string | null
  const endAt = formData.get("endAt") as string | null
  const numWinnersNeededRaw = formData.get("numWinnersNeeded") as string | null
  const numWinnersNeeded = numWinnersNeededRaw ? Number(numWinnersNeededRaw) : null

  if (!name || !startAt || !endAt) {
    redirect(`${votePath}/new?error=${encodeURIComponent("Name and dates are required")}`)
  }

  let tournamentGameIds: string[] = []
  try {
    const raw = formData.get("tournamentGameIds") as string | null
    tournamentGameIds = raw ? JSON.parse(raw) : []
  } catch {
    tournamentGameIds = []
  }

  if (tournamentGameIds.length === 0) {
    redirect(`${votePath}/new?error=${encodeURIComponent("Select at least one game")}`)
  }

  const poll = await prisma.poll.create({
    data: {
      tournamentId,
      name,
      purpose: purpose || null,
      maxVotesPerUser,
      anonymous,
      startAt: new Date(startAt),
      endAt: new Date(endAt),
      numWinnersNeeded,
      createdById: actor.id,
      options: {
        create: tournamentGameIds.map((tournamentGameId) => ({ tournamentGameId })),
      },
    },
  })

  revalidatePath(votePath)
  redirect(`${votePath}/${poll.id}`)
}
