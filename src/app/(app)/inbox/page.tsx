import { requireUser } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { markInboxItemRead, markAllInboxItemsRead } from "@/actions/inbox"
import { PushToggle } from "@/components/push-toggle"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

function describeInboxItem(item: { type: string; payload: unknown }) {
  const payload = (item.payload as Record<string, unknown> | null) ?? {}
  switch (item.type) {
    case "POLL_OPENED":
      return `Voting is open: ${typeof payload.pollName === "string" ? payload.pollName : "a poll"}`
    default:
      return item.type
  }
}

export default async function InboxPage() {
  const user = await requireUser()

  const items = await prisma.inboxItem.findMany({
    where: { recipientUserId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  })

  const unreadCount = items.filter((i) => !i.readAt).length

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Inbox</h1>
        <div className="flex items-center gap-2">
          <PushToggle />
          {unreadCount > 0 && (
            <form action={markAllInboxItemsRead}>
              <Button type="submit" size="sm" variant="secondary">
                Mark all as read
              </Button>
            </form>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nothing here yet. Polls, votes, and assignments from your
            tournaments will show up here.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-2">
          {items.map((item) => (
            <form key={item.id} action={markInboxItemRead}>
              <input type="hidden" name="itemId" value={item.id} />
              <Card
                className={
                  item.readAt ? "opacity-60" : "border-l-4 border-l-primary"
                }
              >
                <CardContent className="flex items-center justify-between gap-3 py-4">
                  <div className="space-y-1">
                    <p className="text-sm">{describeInboxItem(item)}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {item.link && (
                    <Button type="submit" size="sm" variant="ghost">
                      Open
                    </Button>
                  )}
                </CardContent>
              </Card>
            </form>
          ))}
        </div>
      )}
    </div>
  )
}
