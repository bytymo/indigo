"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import type { GameFormat } from "@/generated/prisma/client"

async function tournamentSetupPath(tournamentId: string) {
  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  return `/o/${tournament.organization.slug}/t/${tournament.slug}/setup`
}

export async function addTournamentGame(formData: FormData) {
  const tournamentId = formData.get("tournamentId") as string
  if (!tournamentId) {
    redirect("/organizations")
  }

  await requireTournamentRole(tournamentId, ["ADMIN"])
  const setupPath = await tournamentSetupPath(tournamentId)

  const gameId = formData.get("gameId") as string
  const format = formData.get("format") as GameFormat

  if (!gameId) {
    redirect(`${setupPath}?error=${encodeURIComponent("Pick a game to add")}`)
  }

  const existing = await prisma.tournamentGame.findUnique({
    where: { tournamentId_gameId: { tournamentId, gameId } },
  })
  if (existing) {
    redirect(
      `${setupPath}?error=${encodeURIComponent("That game is already in this tournament")}`
    )
  }

  await prisma.tournamentGame.create({
    data: { tournamentId, gameId, format },
  })

  revalidatePath(setupPath)
}

export async function removeTournamentGame(formData: FormData) {
  const tournamentGameId = formData.get("tournamentGameId") as string
  if (!tournamentGameId) {
    redirect("/organizations")
  }

  const tournamentGame = await prisma.tournamentGame.findUniqueOrThrow({
    where: { id: tournamentGameId },
  })
  await requireTournamentRole(tournamentGame.tournamentId, ["ADMIN"])
  const setupPath = await tournamentSetupPath(tournamentGame.tournamentId)

  await prisma.tournamentGame.delete({ where: { id: tournamentGameId } })

  revalidatePath(setupPath)
}
