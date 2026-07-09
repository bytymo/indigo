import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { addPlayerManually } from "@/actions/roster"
import { updateTeamBranding } from "@/actions/teams"
import { canAssignPlayer } from "@/lib/permissions"
import { PromoteCaptainDialog } from "@/components/promote-captain-dialog"
import { TeamBadge } from "@/components/team-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { TournamentMembership, Team, User } from "@/generated/prisma/client"

type MembershipRow = TournamentMembership & { user: User; team: Team | null }

function RosterSection({
  title,
  memberships,
  tournamentId,
  showPromote,
}: {
  title: string
  memberships: MembershipRow[]
  tournamentId: string
  showPromote?: boolean
}) {
  if (memberships.length === 0) return null

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-muted-foreground">
        {title} ({memberships.length})
      </h3>
      <Card>
        <CardContent className="divide-y py-0">
          {memberships.map((m) => (
            <div key={m.id} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-2">
                <span className="font-medium">
                  {m.user.name ?? m.user.username ?? "Unnamed"}
                </span>
                {!m.user.email && (
                  <Badge variant="secondary" className="text-xs">
                    Guest
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-3">
                {m.team && (
                  <TeamBadge team={m.team} className="text-sm text-muted-foreground" />
                )}
                {showPromote && (
                  <PromoteCaptainDialog
                    tournamentId={tournamentId}
                    membershipId={m.id}
                    playerName={m.user.name ?? m.user.username ?? "this player"}
                  />
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

export default async function RosterPage({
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

  const membership = await requireTournamentRole(tournament.id, [
    "ADMIN",
    "CAPTAIN",
    "PLAYER",
  ])
  const canManage = membership.role === "ADMIN" || membership.role === "CAPTAIN"

  const [memberships, teams] = await Promise.all([
    prisma.tournamentMembership.findMany({
      where: { tournamentId: tournament.id, status: "ACTIVE" },
      include: { user: true, team: true },
      orderBy: { joinedAt: "asc" },
    }),
    prisma.team.findMany({
      where: { tournamentId: tournament.id },
      orderBy: { name: "asc" },
    }),
  ])

  const admins = memberships.filter((m) => m.role === "ADMIN")
  const captains = memberships.filter((m) => m.role === "CAPTAIN")
  const players = memberships.filter((m) => m.role === "PLAYER")

  return (
    <div className="space-y-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Roster</h2>
        {membership.role === "ADMIN" && (
          <p className="text-sm text-muted-foreground">
            Access code:{" "}
            <span className="font-mono font-medium text-foreground">
              {tournament.accessCode}
            </span>
          </p>
        )}
      </div>

      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      {canManage && (
        <Card>
          <CardContent className="py-4">
            <form
              action={addPlayerManually}
              className="flex flex-wrap items-end gap-3"
            >
              <input type="hidden" name="tournamentId" value={tournament.id} />
              <div className="min-w-48 flex-1 space-y-2">
                <Label htmlFor="displayName">Add a player</Label>
                <Input
                  id="displayName"
                  name="displayName"
                  placeholder="Name"
                />
              </div>
              <Button type="submit">Add</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {teams.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">Teams</h3>
          <Card>
            <CardContent className="divide-y py-0">
              {teams.map((team) => (
                <div key={team.id} className="flex items-center justify-between gap-3 py-3">
                  <TeamBadge team={team} className="font-medium" />
                  {canAssignPlayer(membership, team.id) && (
                    <form
                      action={updateTeamBranding}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input type="hidden" name="teamId" value={team.id} />
                      <input
                        type="color"
                        name="colorHex"
                        defaultValue={team.colorHex ?? "#999999"}
                        className="h-8 w-10 rounded border bg-background p-0.5"
                      />
                      <input
                        type="url"
                        name="logoUrl"
                        placeholder="Logo URL (optional)"
                        defaultValue={team.logoUrl ?? ""}
                        className="w-48 rounded-md border bg-background px-2 py-1 text-sm"
                      />
                      <Button type="submit" size="sm" variant="secondary">
                        Save
                      </Button>
                    </form>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      <RosterSection title="Admins" memberships={admins} tournamentId={tournament.id} />
      <RosterSection title="Captains" memberships={captains} tournamentId={tournament.id} />
      <RosterSection
        title="Players"
        memberships={players}
        tournamentId={tournament.id}
        showPromote={membership.role === "ADMIN"}
      />
    </div>
  )
}
