import { cache } from "react"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"

export const getPendingInvitesForCurrentUser = cache(async () => {
  const user = await getCurrentUser()
  if (!user) return []

  const conditions = []
  if (user.email) conditions.push({ email: user.email.toLowerCase() })
  if (user.username) conditions.push({ username: user.username })
  if (conditions.length === 0) return []

  return prisma.invite.findMany({
    where: { status: "PENDING", OR: conditions },
    include: { organization: true, invitedBy: true },
    orderBy: { createdAt: "desc" },
  })
})
