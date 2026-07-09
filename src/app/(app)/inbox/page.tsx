import { requireUser } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { Card, CardContent } from "@/components/ui/card"

export default async function InboxPage() {
  const user = await requireUser()

  const items = await prisma.inboxItem.findMany({
    where: { recipientUserId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  })

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Inbox</h1>

      {items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nothing here yet. Polls, votes, and assignments from your
            tournaments will show up here.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="py-4">{item.type}</CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
