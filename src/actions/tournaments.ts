"use server"

import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireUser, requireOrganizationRole, requireTournamentRole } from "@/lib/auth"
import { slugify } from "@/lib/slug"
import { toDateOrNull } from "@/lib/dates"
import type { DraftOrderStyle } from "@/generated/prisma/client"

export async function createTournament(formData: FormData) {
  const organizationId = formData.get("organizationId") as string
  if (!organizationId) {
    redirect("/organizations")
  }

  const user = await requireUser()
  await requireOrganizationRole(organizationId, ["OWNER", "MEMBER"])
  const organization = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
  })

  const name = (formData.get("name") as string | null)?.trim()
  const accessCode = (formData.get("accessCode") as string | null)?.trim()
  const draftOrderStyle = formData.get("draftOrderStyle") as DraftOrderStyle
  const daysRaw = formData.get("days") as string | null

  const newTournamentUrl = `/o/${organization.slug}/tournaments/new`

  if (!name || !accessCode) {
    redirect(`${newTournamentUrl}?error=${encodeURIComponent("Name and access code are required")}`)
  }

  let days: { date: string; label?: string }[] = []
  try {
    days = daysRaw ? JSON.parse(daysRaw) : []
  } catch {
    days = []
  }
  days = days.filter((d) => d.date)
  if (days.length === 0) {
    redirect(`${newTournamentUrl}?error=${encodeURIComponent("At least one tournament day is required")}`)
  }

  const existingCode = await prisma.tournament.findUnique({ where: { accessCode } })
  if (existingCode) {
    redirect(
      `${newTournamentUrl}?error=${encodeURIComponent("That access code is already in use — try another.")}`
    )
  }

  const baseSlug = slugify(name) || "tournament"
  let slug = baseSlug
  let suffix = 1
  while (
    await prisma.tournament.findUnique({
      where: { organizationId_slug: { organizationId, slug } },
    })
  ) {
    suffix += 1
    slug = `${baseSlug}-${suffix}`
  }

  const tournament = await prisma.tournament.create({
    data: {
      organizationId,
      name,
      slug,
      accessCode,
      draftOrderStyle,
      signupStart: toDateOrNull(formData.get("signupStart")),
      signupEnd: toDateOrNull(formData.get("signupEnd")),
      draftDate: toDateOrNull(formData.get("draftDate")),
      votingStart: toDateOrNull(formData.get("votingStart")),
      votingEnd: toDateOrNull(formData.get("votingEnd")),
      createdById: user.id,
      days: {
        create: days.map((day, index) => ({
          date: new Date(day.date),
          dayNumber: index + 1,
          label: day.label || null,
        })),
      },
      memberships: {
        create: { userId: user.id, role: "ADMIN", status: "ACTIVE" },
      },
      scoringScheme: {
        create: { type: "LINEAR", config: {} },
      },
    },
  })

  redirect(`/o/${organization.slug}/t/${tournament.slug}`)
}

export async function updateTournamentGeneral(formData: FormData) {
  const tournamentId = formData.get("tournamentId") as string
  if (!tournamentId) {
    redirect("/organizations")
  }

  await requireTournamentRole(tournamentId, ["ADMIN"])

  const tournament = await prisma.tournament.findUniqueOrThrow({
    where: { id: tournamentId },
    include: { organization: true },
  })
  const setupUrl = `/o/${tournament.organization.slug}/t/${tournament.slug}/setup`

  const name = (formData.get("name") as string | null)?.trim()
  const accessCode = (formData.get("accessCode") as string | null)?.trim()
  const draftOrderStyle = formData.get("draftOrderStyle") as DraftOrderStyle

  if (!name || !accessCode) {
    redirect(`${setupUrl}?error=${encodeURIComponent("Name and access code are required")}`)
  }

  if (accessCode !== tournament.accessCode) {
    const existingCode = await prisma.tournament.findUnique({ where: { accessCode } })
    if (existingCode) {
      redirect(
        `${setupUrl}?error=${encodeURIComponent("That access code is already in use — try another.")}`
      )
    }
  }

  await prisma.tournament.update({
    where: { id: tournamentId },
    data: {
      name,
      accessCode,
      draftOrderStyle,
      signupStart: toDateOrNull(formData.get("signupStart")),
      signupEnd: toDateOrNull(formData.get("signupEnd")),
      draftDate: toDateOrNull(formData.get("draftDate")),
      votingStart: toDateOrNull(formData.get("votingStart")),
      votingEnd: toDateOrNull(formData.get("votingEnd")),
    },
  })

  redirect(`${setupUrl}?saved=1`)
}
