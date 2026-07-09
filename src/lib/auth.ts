import { redirect } from "next/navigation"
import { cache } from "react"
import { prisma } from "@/lib/db"
import { createClient } from "@/lib/supabase/server"
import type { OrganizationRole, TournamentRole } from "@/generated/prisma/client"

/// Looks up (and lazily creates) the public.User row matching the current
/// Supabase Auth session. There's no Postgres trigger syncing auth.users
/// into public.User, so the first authenticated request for a given user
/// is what creates their row. Guests (signInAnonymously()) are real
/// sessions with no email — only session existence is required here, not
/// an email; the join flow (actions/join.ts) is what sets username/name.
export const getCurrentUser = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser()

  if (!authUser) {
    return null
  }

  return prisma.user.upsert({
    where: { id: authUser.id },
    update: {},
    create: {
      id: authUser.id,
      email: authUser.email ?? null,
      name: (authUser.user_metadata?.full_name as string | undefined) ?? null,
      avatarUrl: (authUser.user_metadata?.avatar_url as string | undefined) ?? null,
    },
  })
})

export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) {
    redirect("/login")
  }
  return user
}

export const getOrganizationMembership = cache(async (organizationId: string) => {
  const user = await getCurrentUser()
  if (!user) return null

  return prisma.organizationMembership.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
  })
})

export const getTournamentMembership = cache(async (tournamentId: string) => {
  const user = await getCurrentUser()
  if (!user) return null

  return prisma.tournamentMembership.findUnique({
    where: { userId_tournamentId: { userId: user.id, tournamentId } },
  })
})

export async function requireOrganizationRole(
  organizationId: string,
  roles: OrganizationRole[]
) {
  const membership = await getOrganizationMembership(organizationId)
  if (!membership || membership.status !== "ACTIVE" || !roles.includes(membership.role)) {
    redirect("/organizations")
  }
  return membership
}

export async function requireTournamentRole(
  tournamentId: string,
  roles: TournamentRole[]
) {
  const membership = await getTournamentMembership(tournamentId)
  if (!membership || membership.status !== "ACTIVE" || !roles.includes(membership.role)) {
    redirect("/")
  }
  return membership
}

/// The global game library is shared across every organization, so editing
/// it is gated on "admin of at least one tournament, anywhere" rather than
/// a specific org/tournament role.
export async function requireAnyTournamentAdmin() {
  const user = await requireUser()
  const membership = await prisma.tournamentMembership.findFirst({
    where: { userId: user.id, role: "ADMIN", status: "ACTIVE" },
  })
  if (!membership) {
    redirect("/organizations")
  }
  return user
}
