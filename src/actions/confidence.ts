"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import { canAssignPlayer } from "@/lib/permissions"

async function tournamentConfidencePath(tournamentId: string) {
  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  return `/o/${tournament.organization.slug}/t/${tournament.slug}/confidence`
}

export async function createConfidenceSurvey(formData: FormData) {
  const teamId = formData.get("teamId") as string
  if (!teamId) {
    redirect("/organizations")
  }

  const team = await prisma.team.findUniqueOrThrow({ where: { id: teamId } })
  const actor = await requireTournamentRole(team.tournamentId, ["ADMIN", "CAPTAIN"])
  const confidencePath = await tournamentConfidencePath(team.tournamentId)

  if (!canAssignPlayer(actor, teamId)) {
    redirect(
      `${confidencePath}?error=${encodeURIComponent(
        "You can only start a survey for your own team"
      )}`
    )
  }

  const dueAtRaw = formData.get("dueAt") as string | null

  await prisma.confidenceSurvey.create({
    data: {
      teamId,
      createdById: actor.id,
      dueAt: dueAtRaw ? new Date(dueAtRaw) : null,
    },
  })

  revalidatePath(confidencePath)
}

export async function submitConfidenceResponses(formData: FormData) {
  const surveyId = formData.get("surveyId") as string
  if (!surveyId) {
    redirect("/organizations")
  }

  const survey = await prisma.confidenceSurvey.findUniqueOrThrow({
    where: { id: surveyId },
    include: { team: true },
  })
  const actor = await requireTournamentRole(survey.team.tournamentId, [
    "ADMIN",
    "CAPTAIN",
    "PLAYER",
  ])
  const confidencePath = await tournamentConfidencePath(survey.team.tournamentId)

  if (actor.teamId !== survey.teamId) {
    redirect(
      `${confidencePath}?error=${encodeURIComponent(
        "You can only respond to your own team's survey"
      )}`
    )
  }

  const selectedGames = await prisma.tournamentGame.findMany({
    where: { tournamentId: survey.team.tournamentId, status: "SELECTED" },
    select: { id: true },
  })

  const upserts = []
  for (const g of selectedGames) {
    const raw = formData.get(`score_${g.id}`) as string | null
    if (raw === null || raw === "") continue
    const score = Number(raw)
    if (!Number.isInteger(score) || score < 1 || score > 5) continue

    upserts.push(
      prisma.confidenceResponse.upsert({
        where: {
          surveyId_tournamentGameId_playerMembershipId: {
            surveyId,
            tournamentGameId: g.id,
            playerMembershipId: actor.id,
          },
        },
        create: {
          surveyId,
          tournamentGameId: g.id,
          playerMembershipId: actor.id,
          score,
        },
        update: { score },
      })
    )
  }

  if (upserts.length > 0) {
    await prisma.$transaction(upserts)
  }

  revalidatePath(confidencePath)
}
