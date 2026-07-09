import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireOrganizationRole } from "@/lib/auth"

export default async function OrganizationLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params

  const organization = await prisma.organization.findUnique({
    where: { slug: orgSlug },
  })

  if (!organization) {
    notFound()
  }

  // Membership is required — organizations are private, invite-only groups.
  await requireOrganizationRole(organization.id, ["OWNER", "MEMBER"])

  return <>{children}</>
}
