import Link from "next/link"
import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { generateGameSlots } from "@/actions/assignments"
import { canAssignPlayer } from "@/lib/permissions"
import { SlotAssignmentSelect } from "@/components/slot-assignment-select"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

function displayName(user: { name: string | null; username: string | null }) {
  return user.name ?? user.username ?? "Unnamed"
}

export default async function AssignmentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string; slug: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { orgSlug, slug } = await params
  const { error } = await searchParams

  const result = await getTournamentByOrgAndSlug(orgSlug, slug)
  if (!result) {
    notFound()
  }
  const { tournament } = result

  const membership = await requireTournamentRole(tournament.id, ["ADMIN", "CAPTAIN", "PLAYER"])
  const isAdmin = membership.role === "ADMIN"

  const [teams, slots] = await Promise.all([
    prisma.team.findMany({
      where: { tournamentId: tournament.id },
      include: { members: { include: { user: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.gameSlot.findMany({
      where: { tournamentGame: { tournamentId: tournament.id } },
      include: {
        tournamentGame: { include: { game: true } },
        tournamentDay: true,
        assignments: true,
      },
      orderBy: [
        { tournamentGame: { game: { title: "asc" } } },
        { tournamentDay: { dayNumber: "asc" } },
      ],
    }),
  ])

  const slotsByGame = new Map<string, typeof slots>()
  for (const slot of slots) {
    const list = slotsByGame.get(slot.tournamentGameId) ?? []
    list.push(slot)
    slotsByGame.set(slot.tournamentGameId, list)
  }

  return (
    <div className="space-y-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Assignments</h2>
        <div className="flex items-center gap-4">
          <Link
            href={`/o/${orgSlug}/t/${slug}/confidence`}
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Confidence surveys
          </Link>
          {isAdmin && (
            <form action={generateGameSlots}>
              <input type="hidden" name="tournamentId" value={tournament.id} />
              <Button type="submit" size="sm" variant="secondary">
                Generate game slots
              </Button>
            </form>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {slots.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No game slots yet.
          </CardContent>
        </Card>
      ) : (
        [...slotsByGame.entries()].map(([tournamentGameId, gameSlots]) => (
          <Card key={tournamentGameId}>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">
                {gameSlots[0].tournamentGame.game.title}
              </CardTitle>
              {gameSlots[0].tournamentGame.format === "BRACKET_4" && (
                <Link
                  href={`/o/${orgSlug}/t/${slug}/bracket/${tournamentGameId}`}
                  className="text-sm text-muted-foreground underline-offset-4 hover:underline"
                >
                  View bracket
                </Link>
              )}
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="p-2 font-medium">Day</th>
                    {teams.map((team) => (
                      <th key={team.id} className="p-2 font-medium">
                        {team.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {gameSlots.map((slot) => (
                    <tr key={slot.id} className="border-t">
                      <td className="p-2">
                        <Link
                          href={`/o/${orgSlug}/t/${slug}/games/${slot.id}`}
                          className="underline-offset-4 hover:underline"
                        >
                          {slot.tournamentDay.label ?? `Day ${slot.tournamentDay.dayNumber}`}
                        </Link>
                      </td>
                      {teams.map((team) => {
                        const assignment = slot.assignments.find((a) => a.teamId === team.id)
                        const canEdit = canAssignPlayer(membership, team.id)
                        const roster = team.members.map((m) => ({
                          id: m.id,
                          name: displayName(m.user),
                        }))
                        const assignedMember = assignment
                          ? team.members.find((m) => m.id === assignment.playerMembershipId)
                          : undefined

                        return (
                          <td key={team.id} className="p-2">
                            {canEdit ? (
                              <SlotAssignmentSelect
                                gameSlotId={slot.id}
                                teamId={team.id}
                                currentPlayerMembershipId={assignment?.playerMembershipId ?? null}
                                roster={roster}
                              />
                            ) : (
                              <span>{assignedMember ? displayName(assignedMember.user) : "—"}</span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
