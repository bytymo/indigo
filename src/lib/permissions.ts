import { prisma } from "@/lib/db"
import type { TournamentMembership } from "@/generated/prisma/client"

/**
 * Player can edit their own placement; captain can edit anyone on their own
 * team; admin can edit anyone; and — per the "player can update all scores
 * for a game instance they played in" rule — anyone with a GameAssignment
 * on this exact slot can edit every result in that slot, regardless of team.
 */
export async function canEditGameResult(
  actor: TournamentMembership,
  gameSlotId: string,
  targetMembershipId: string
): Promise<boolean> {
  if (actor.role === "ADMIN") return true
  if (actor.id === targetMembershipId) return true

  if (actor.role === "CAPTAIN" && actor.teamId) {
    const target = await prisma.tournamentMembership.findUnique({
      where: { id: targetMembershipId },
      select: { teamId: true },
    })
    if (target?.teamId && target.teamId === actor.teamId) return true
  }

  const playedInSlot = await prisma.gameAssignment.findFirst({
    where: { gameSlotId, playerMembershipId: actor.id },
    select: { id: true },
  })
  return playedInSlot !== null
}

/** Captain assigns only from their own team; admin can assign/override any team. */
export function canAssignPlayer(actor: TournamentMembership, teamId: string): boolean {
  if (actor.role === "ADMIN") return true
  return actor.role === "CAPTAIN" && actor.teamId === teamId
}

export function canManagePoll(actor: TournamentMembership): boolean {
  return actor.role === "ADMIN"
}

export function canManageTournamentSettings(actor: TournamentMembership): boolean {
  return actor.role === "ADMIN"
}

/** Gate for admin overrides of votes, assignments, and scores — pair with an AuditLog write. */
export function canOverride(actor: TournamentMembership): boolean {
  return actor.role === "ADMIN"
}
