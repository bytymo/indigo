import type { TournamentPhase } from "@/generated/prisma/client"

export const PHASE_ORDER: TournamentPhase[] = [
  "SETUP",
  "SIGNUP_DRAFT",
  "VOTING",
  "ASSIGNMENTS",
  "LIVE",
  "COMPLETED",
  "ARCHIVED",
]

export const PHASE_LABELS: Record<TournamentPhase, string> = {
  SETUP: "Setup",
  SIGNUP_DRAFT: "Signup & Draft",
  VOTING: "Game Voting",
  ASSIGNMENTS: "Assignments",
  LIVE: "Live",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
}
