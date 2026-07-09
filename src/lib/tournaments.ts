import { cache } from "react"
import { prisma } from "@/lib/db"

export const getTournamentByOrgAndSlug = cache(
  async (orgSlug: string, tournamentSlug: string) => {
    const organization = await prisma.organization.findUnique({
      where: { slug: orgSlug },
    })
    if (!organization) return null

    const tournament = await prisma.tournament.findUnique({
      where: {
        organizationId_slug: { organizationId: organization.id, slug: tournamentSlug },
      },
    })
    if (!tournament) return null

    return { organization, tournament }
  }
)
