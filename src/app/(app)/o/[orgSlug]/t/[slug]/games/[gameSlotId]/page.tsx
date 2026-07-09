import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { canEditGameResult } from "@/lib/permissions"
import { submitGameResult } from "@/actions/results"
import { postGameComment } from "@/actions/comments"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"

function displayName(user: { name: string | null; username: string | null }) {
  return user.name ?? user.username ?? "Unnamed"
}

export default async function GameSlotPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; slug: string; gameSlotId: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { orgSlug, slug, gameSlotId } = await params
  const { error } = await searchParams

  const result = await getTournamentByOrgAndSlug(orgSlug, slug)
  if (!result) {
    notFound()
  }
  const { tournament } = result

  const membership = await requireTournamentRole(tournament.id, ["ADMIN", "CAPTAIN", "PLAYER"])

  const slot = await prisma.gameSlot.findUnique({
    where: { id: gameSlotId },
    include: {
      tournamentGame: { include: { game: true } },
      tournamentDay: true,
      assignments: { include: { team: true, player: { include: { user: true } } } },
      results: true,
      comments: {
        include: { author: { include: { user: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  })

  if (!slot || slot.tournamentGame.tournamentId !== tournament.id) {
    notFound()
  }

  const resultByPlayer = new Map(slot.results.map((r) => [r.playerMembershipId, r]))
  const editableFlags = await Promise.all(
    slot.assignments.map((a) => canEditGameResult(membership, slot.id, a.playerMembershipId))
  )

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12">
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle>{slot.tournamentGame.game.title}</CardTitle>
          <Badge variant="secondary">
            {slot.tournamentDay.label ?? `Day ${slot.tournamentDay.dayNumber}`}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          {slot.assignments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No one is assigned to this slot yet.</p>
          ) : (
            <ul className="divide-y">
              {slot.assignments.map((a, i) => {
                const existing = resultByPlayer.get(a.playerMembershipId)
                const canEdit = editableFlags[i]
                return (
                  <li
                    key={a.id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: a.team.colorHex ?? "#999" }}
                      />
                      <span className="font-medium">{displayName(a.player.user)}</span>
                      <span className="text-muted-foreground">{a.team.name}</span>
                    </div>

                    {canEdit ? (
                      <form action={submitGameResult} className="flex items-center gap-2">
                        <input type="hidden" name="gameSlotId" value={slot.id} />
                        <input
                          type="hidden"
                          name="playerMembershipId"
                          value={a.playerMembershipId}
                        />
                        <label className="text-xs text-muted-foreground">Place</label>
                        <input
                          type="number"
                          name="placement"
                          min={1}
                          defaultValue={existing?.placement ?? ""}
                          className="w-14 rounded-md border bg-background px-2 py-1 text-sm"
                        />
                        <Button type="submit" size="sm" variant="secondary">
                          Save
                        </Button>
                        {existing && (
                          <span className="text-xs text-muted-foreground">
                            {existing.points} pts
                          </span>
                        )}
                      </form>
                    ) : existing ? (
                      <span className="text-muted-foreground">
                        #{existing.placement} · {existing.points} pts
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Comments</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {slot.comments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No comments yet.</p>
          ) : (
            <ul className="space-y-3">
              {slot.comments.map((c) => (
                <li key={c.id} className="text-sm">
                  <div className="flex items-baseline gap-2">
                    <span className="font-medium">{displayName(c.author.user)}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(c.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-muted-foreground">{c.body}</p>
                </li>
              ))}
            </ul>
          )}

          <form action={postGameComment} className="space-y-2">
            <input type="hidden" name="gameSlotId" value={slot.id} />
            <Textarea name="body" placeholder="Add a comment…" required />
            <Button type="submit" size="sm">
              Post
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
