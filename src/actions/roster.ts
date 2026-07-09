"use server"

import { randomUUID } from "crypto"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireTournamentRole } from "@/lib/auth"
import { slugify } from "@/lib/slug"

/// Creates a placeholder guest User with no Supabase Auth session at all
/// (id is a plain random UUID, not an auth UID) — usable everywhere a
/// TournamentMembership is needed (draft, assignments, scores), but not
/// independently loggable-into until reconciled with a real session, which
/// isn't built yet. Reasonable for "admin pre-registers someone who isn't
/// here right now"; matches "guest" semantics one step further than self-
/// service join.
export async function addPlayerManually(formData: FormData) {
  const tournamentId = formData.get("tournamentId") as string
  if (!tournamentId) {
    redirect("/organizations")
  }

  await requireTournamentRole(tournamentId, ["ADMIN", "CAPTAIN"])

  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  const rosterPath = `/o/${tournament.organization.slug}/t/${tournament.slug}/roster`

  const displayName = (formData.get("displayName") as string | null)?.trim()
  if (!displayName) {
    redirect(`${rosterPath}?error=${encodeURIComponent("Enter a name")}`)
  }

  const baseUsername = slugify(displayName) || "player"
  let username = baseUsername
  let suffix = 1
  while (await prisma.user.findUnique({ where: { username } })) {
    suffix += 1
    username = `${baseUsername}-${suffix}`
  }

  const newUser = await prisma.user.create({
    data: { id: randomUUID(), name: displayName, username },
  })

  await prisma.organizationMembership.create({
    data: {
      userId: newUser.id,
      organizationId: tournament.organizationId,
      role: "MEMBER",
      status: "ACTIVE",
    },
  })

  await prisma.tournamentMembership.create({
    data: { userId: newUser.id, tournamentId, role: "PLAYER", status: "ACTIVE" },
  })

  revalidatePath(rosterPath)
}
