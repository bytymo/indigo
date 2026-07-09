"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import { sendPushToUser } from "@/lib/push"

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

export async function openPoll(formData: FormData) {
  const pollId = formData.get("pollId") as string
  if (!pollId) {
    redirect("/organizations")
  }

  const poll = await prisma.poll.findUniqueOrThrow({ where: { id: pollId } })
  const actor = await requireTournamentRole(poll.tournamentId, ["ADMIN"])
  const { votePath } = await tournamentVotePath(poll.tournamentId)
  const pollPath = `${votePath}/${pollId}`

  if (poll.resultStatus !== "DRAFT") {
    redirect(`${pollPath}?error=${encodeURIComponent("Only draft polls can be opened")}`)
  }

  const activeMembers = await prisma.tournamentMembership.findMany({
    where: { tournamentId: poll.tournamentId, status: "ACTIVE" },
    select: { userId: true },
  })

  await prisma.$transaction([
    prisma.poll.update({
      where: { id: pollId },
      data: { resultStatus: "OPEN" },
    }),
    prisma.auditLog.create({
      data: {
        tournamentId: poll.tournamentId,
        actorMembershipId: actor.id,
        action: "POLL_OPENED",
        entityType: "Poll",
        entityId: pollId,
        before: { resultStatus: poll.resultStatus },
        after: { resultStatus: "OPEN" },
      },
    }),
    prisma.inboxItem.createMany({
      data: activeMembers.map((m) => ({
        recipientUserId: m.userId,
        tournamentId: poll.tournamentId,
        type: "POLL_OPENED",
        payload: { pollId, pollName: poll.name },
        link: pollPath,
      })),
    }),
  ])

  await Promise.all(
    activeMembers.map((m) =>
      sendPushToUser(m.userId, {
        title: "Voting is open",
        body: poll.name,
        url: pollPath,
      })
    )
  )

  revalidatePath(votePath)
  revalidatePath(pollPath)
}

export async function closePoll(formData: FormData) {
  const pollId = formData.get("pollId") as string
  if (!pollId) {
    redirect("/organizations")
  }

  const poll = await prisma.poll.findUniqueOrThrow({ where: { id: pollId } })
  const actor = await requireTournamentRole(poll.tournamentId, ["ADMIN"])
  const { votePath } = await tournamentVotePath(poll.tournamentId)
  const pollPath = `${votePath}/${pollId}`

  if (poll.resultStatus !== "OPEN") {
    redirect(`${pollPath}?error=${encodeURIComponent("Only open polls can be closed")}`)
  }

  await prisma.$transaction([
    prisma.poll.update({
      where: { id: pollId },
      data: { resultStatus: "CLOSED" },
    }),
    prisma.auditLog.create({
      data: {
        tournamentId: poll.tournamentId,
        actorMembershipId: actor.id,
        action: "POLL_CLOSED",
        entityType: "Poll",
        entityId: pollId,
        before: { resultStatus: poll.resultStatus },
        after: { resultStatus: "CLOSED" },
      },
    }),
  ])

  revalidatePath(votePath)
  revalidatePath(pollPath)
}

export async function castVote(formData: FormData) {
  const pollId = formData.get("pollId") as string
  if (!pollId) {
    redirect("/organizations")
  }

  const poll = await prisma.poll.findUniqueOrThrow({ where: { id: pollId } })
  const actor = await requireTournamentRole(poll.tournamentId, ["ADMIN", "CAPTAIN", "PLAYER"])
  const { votePath } = await tournamentVotePath(poll.tournamentId)
  const pollPath = `${votePath}/${pollId}`

  if (poll.resultStatus !== "OPEN") {
    redirect(`${pollPath}?error=${encodeURIComponent("This poll isn't open for voting")}`)
  }

  let pollOptionIds: string[] = []
  try {
    const raw = formData.get("pollOptionIds") as string | null
    pollOptionIds = raw ? JSON.parse(raw) : []
  } catch {
    pollOptionIds = []
  }

  const validOptions = await prisma.pollOption.findMany({
    where: { pollId, id: { in: pollOptionIds } },
    select: { id: true },
  })
  const validIds = validOptions.map((o) => o.id)

  if (validIds.length > poll.maxVotesPerUser) {
    redirect(
      `${pollPath}?error=${encodeURIComponent(
        `You can vote for at most ${poll.maxVotesPerUser} option(s)`
      )}`
    )
  }

  await prisma.$transaction([
    prisma.pollVote.deleteMany({
      where: { pollId, voterMembershipId: actor.id },
    }),
    prisma.pollVote.createMany({
      data: validIds.map((pollOptionId) => ({
        pollId,
        pollOptionId,
        voterMembershipId: actor.id,
      })),
    }),
  ])

  revalidatePath(pollPath)
}

export async function finalizePoll(formData: FormData) {
  const pollId = formData.get("pollId") as string
  if (!pollId) {
    redirect("/organizations")
  }

  const poll = await prisma.poll.findUniqueOrThrow({ where: { id: pollId } })
  const actor = await requireTournamentRole(poll.tournamentId, ["ADMIN"])
  const { votePath } = await tournamentVotePath(poll.tournamentId)
  const pollPath = `${votePath}/${pollId}`

  if (poll.resultStatus !== "CLOSED") {
    redirect(`${pollPath}?error=${encodeURIComponent("Only closed polls can be finalized")}`)
  }

  let winningTournamentGameIds: string[] = []
  try {
    const raw = formData.get("winningTournamentGameIds") as string | null
    winningTournamentGameIds = raw ? JSON.parse(raw) : []
  } catch {
    winningTournamentGameIds = []
  }

  if (winningTournamentGameIds.length === 0) {
    redirect(`${pollPath}?error=${encodeURIComponent("Select at least one winning game")}`)
  }

  const validOptions = await prisma.pollOption.findMany({
    where: { pollId, tournamentGameId: { in: winningTournamentGameIds } },
    select: { tournamentGameId: true },
  })
  const validGameIds = validOptions.map((o) => o.tournamentGameId)

  await prisma.$transaction([
    prisma.tournamentGame.updateMany({
      where: { id: { in: validGameIds }, tournamentId: poll.tournamentId },
      data: { status: "SELECTED" },
    }),
    prisma.poll.update({
      where: { id: pollId },
      data: { resultStatus: "FINALIZED" },
    }),
    prisma.auditLog.create({
      data: {
        tournamentId: poll.tournamentId,
        actorMembershipId: actor.id,
        action: "POLL_FINALIZED",
        entityType: "Poll",
        entityId: pollId,
        before: { resultStatus: poll.resultStatus },
        after: { resultStatus: "FINALIZED", selectedTournamentGameIds: validGameIds },
      },
    }),
  ])

  revalidatePath(votePath)
  revalidatePath(pollPath)
}
