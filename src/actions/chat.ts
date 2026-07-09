"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import { publishToTournamentChat } from "@/lib/realtime"

export async function postChatMessage(formData: FormData) {
  const tournamentId = formData.get("tournamentId") as string
  const body = (formData.get("body") as string | null)?.trim()

  if (!tournamentId) {
    redirect("/organizations")
  }

  const actor = await requireTournamentRole(tournamentId, ["ADMIN", "CAPTAIN", "PLAYER"])

  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  const chatPath = `/o/${tournament.organization.slug}/t/${tournament.slug}/chat`

  if (!body) {
    redirect(`${chatPath}?error=${encodeURIComponent("Message can't be empty")}`)
  }

  const message = await prisma.chatMessage.create({
    data: { tournamentId, authorMembershipId: actor.id, body },
    include: { author: { include: { user: true } } },
  })

  await publishToTournamentChat(tournamentId, "message", {
    id: message.id,
    body: message.body,
    createdAt: message.createdAt.toISOString(),
    authorMembershipId: message.authorMembershipId,
    authorName: message.author.user.name ?? message.author.user.username ?? "Unnamed",
  })

  revalidatePath(chatPath)
}
