import Link from "next/link"
import { Inbox } from "lucide-react"
import { requireUser } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { Button } from "@/components/ui/button"
import { OrgSwitcher } from "@/components/org-switcher"
import { UserMenu } from "@/components/user-menu"

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await requireUser()

  const memberships = await prisma.organizationMembership.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    include: { organization: { select: { slug: true, name: true } } },
    orderBy: { joinedAt: "asc" },
  })

  const organizations = memberships.map((m) => m.organization)

  const unreadCount = await prisma.inboxItem.count({
    where: { recipientUserId: user.id, readAt: null },
  })

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center justify-between border-b px-4">
        <div className="flex items-center gap-1">
          <Link href="/organizations" className="px-2 font-semibold">
            Indigo
          </Link>
          {organizations.length > 0 && <OrgSwitcher organizations={organizations} />}
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="icon" className="relative">
            <Link href="/inbox" aria-label={`Inbox${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}>
              <Inbox className="size-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive" />
              )}
            </Link>
          </Button>
          <UserMenu
            name={user.name}
            username={user.username}
            email={user.email}
            avatarUrl={user.avatarUrl}
          />
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  )
}
