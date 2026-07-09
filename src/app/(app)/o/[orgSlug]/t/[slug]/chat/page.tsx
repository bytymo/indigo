import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { ChatRoom } from "@/components/chat-room"

export default async function ChatPage({
  params,
}: {
  params: Promise<{ orgSlug: string; slug: string }>
}) {
  const { orgSlug, slug } = await params

  const result = await getTournamentByOrgAndSlug(orgSlug, slug)
  if (!result) {
    notFound()
  }
  const { tournament } = result

  const membership = await requireTournamentRole(tournament.id, ["ADMIN", "CAPTAIN", "PLAYER"])

  const messages = await prisma.chatMessage.findMany({
    where: { tournamentId: tournament.id },
    include: { author: { include: { user: true } } },
    orderBy: { createdAt: "asc" },
    take: 100,
  })

  const initialMessages = messages.map((m) => ({
    id: m.id,
    body: m.body,
    createdAt: m.createdAt.toISOString(),
    authorMembershipId: m.authorMembershipId,
    authorName: m.author.user.name ?? m.author.user.username ?? "Unnamed",
  }))

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12">
      <h2 className="text-lg font-medium">Tournament chat</h2>
      <ChatRoom
        tournamentId={tournament.id}
        initialMessages={initialMessages}
        viewerMembershipId={membership.id}
      />
    </div>
  )
}
