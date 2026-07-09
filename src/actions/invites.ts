"use server"

import { randomUUID } from "crypto"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireUser, requireOrganizationRole } from "@/lib/auth"
import { slugify } from "@/lib/slug"
import type { OrganizationRole } from "@/generated/prisma/client"

export async function inviteToOrganization(formData: FormData) {
  const organizationId = formData.get("organizationId") as string
  if (!organizationId) {
    redirect("/organizations")
  }

  const actor = await requireUser()
  await requireOrganizationRole(organizationId, ["OWNER"])

  const organization = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
  })
  const orgPath = `/o/${organization.slug}`

  const identifier = (formData.get("identifier") as string | null)?.trim()
  const role = formData.get("role") as OrganizationRole

  if (!identifier) {
    redirect(`${orgPath}?error=${encodeURIComponent("Enter an email or username")}`)
  }

  const isEmail = identifier.includes("@")
  const email = isEmail ? identifier.toLowerCase() : null
  const username = isEmail ? null : slugify(identifier)

  await prisma.invite.create({
    data: {
      organizationId,
      scope: "ORGANIZATION",
      orgRole: role,
      email,
      username,
      invitedById: actor.id,
      token: randomUUID(),
    },
  })

  revalidatePath(orgPath)
}

export async function acceptInvite(formData: FormData) {
  const inviteId = formData.get("inviteId") as string
  const user = await requireUser()

  const invite = await prisma.invite.findUniqueOrThrow({ where: { id: inviteId } })

  if (invite.status !== "PENDING") {
    redirect("/organizations")
  }

  await prisma.$transaction([
    prisma.organizationMembership.upsert({
      where: {
        userId_organizationId: { userId: user.id, organizationId: invite.organizationId },
      },
      update: { status: "ACTIVE" },
      create: {
        userId: user.id,
        organizationId: invite.organizationId,
        role: invite.orgRole ?? "MEMBER",
        status: "ACTIVE",
      },
    }),
    prisma.invite.update({
      where: { id: inviteId },
      data: { status: "ACCEPTED", respondedAt: new Date() },
    }),
  ])

  revalidatePath("/organizations")
}

export async function declineInvite(formData: FormData) {
  const inviteId = formData.get("inviteId") as string
  await requireUser()

  await prisma.invite.update({
    where: { id: inviteId },
    data: { status: "DECLINED", respondedAt: new Date() },
  })

  revalidatePath("/organizations")
}
