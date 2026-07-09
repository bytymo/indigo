"use server"

import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { createClient } from "@/lib/supabase/server"
import { slugify } from "@/lib/slug"

export async function joinTournamentWithCode(formData: FormData) {
  const accessCode = (formData.get("accessCode") as string | null)?.trim()
  const displayName = (formData.get("displayName") as string | null)?.trim()

  if (!accessCode) {
    redirect(`/join?error=${encodeURIComponent("Enter an access code")}`)
  }

  const tournament = await prisma.tournament.findUnique({
    where: { accessCode },
    include: { organization: true },
  })

  if (!tournament) {
    redirect(`/join?error=${encodeURIComponent("That access code wasn't found")}`)
  }

  const supabase = await createClient()
  const {
    data: { user: existingAuthUser },
  } = await supabase.auth.getUser()

  let userId: string

  if (existingAuthUser) {
    // Already signed in (guest or real account) — just add them to this
    // tournament under their existing identity. Never touch name/username
    // here, even if they typed a display name: that would silently
    // overwrite a profile that isn't new.
    userId = existingAuthUser.id
  } else {
    if (!displayName) {
      redirect(
        `/join?error=${encodeURIComponent("Pick a display name")}&accessCode=${encodeURIComponent(accessCode)}`
      )
    }

    const { data, error } = await supabase.auth.signInAnonymously()
    if (error || !data.user) {
      redirect(`/join?error=${encodeURIComponent("Could not start a session — try again")}`)
    }
    userId = data.user.id

    const baseUsername = slugify(displayName) || "guest"
    let username = baseUsername
    let suffix = 1
    while (await prisma.user.findUnique({ where: { username } })) {
      suffix += 1
      username = `${baseUsername}-${suffix}`
    }

    await prisma.user.create({
      data: { id: userId, name: displayName, username },
    })
  }

  const organizationId = tournament.organizationId

  await prisma.organizationMembership.upsert({
    where: { userId_organizationId: { userId, organizationId } },
    update: {},
    create: { userId, organizationId, role: "MEMBER", status: "ACTIVE" },
  })

  await prisma.tournamentMembership.upsert({
    where: { userId_tournamentId: { userId, tournamentId: tournament.id } },
    update: {},
    create: { userId, tournamentId: tournament.id, role: "PLAYER", status: "ACTIVE" },
  })

  redirect(`/o/${tournament.organization.slug}/t/${tournament.slug}`)
}
