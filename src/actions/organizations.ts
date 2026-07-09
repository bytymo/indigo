"use server"

import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireUser } from "@/lib/auth"
import { slugify } from "@/lib/slug"

export async function createOrganization(formData: FormData) {
  const user = await requireUser()
  const name = (formData.get("name") as string | null)?.trim()

  if (!name) {
    redirect("/organizations/new?error=Name+is+required")
  }

  const baseSlug = slugify(name) || "org"
  let slug = baseSlug
  let suffix = 1
  while (await prisma.organization.findUnique({ where: { slug } })) {
    suffix += 1
    slug = `${baseSlug}-${suffix}`
  }

  const org = await prisma.organization.create({
    data: {
      name,
      slug,
      createdById: user.id,
      memberships: {
        create: {
          userId: user.id,
          role: "OWNER",
          status: "ACTIVE",
        },
      },
    },
  })

  redirect(`/o/${org.slug}`)
}
