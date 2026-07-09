import type { ScoringSchemeType } from "@/generated/prisma/client"

export type ScoringConfig = {
  /** WINNER_TAKE_ALL: points awarded to 1st place. Defaults to 1. */
  winnerPoints?: number
  /** BONUS_PUNISHMENT / CUSTOM: points by placement, index 0 = 1st place. */
  tiers?: number[]
}

/**
 * Points for a given placement in a slot with `participantCount` entrants.
 * LINEAR and WINNER_TAKE_ALL scale automatically to participant count;
 * BONUS_PUNISHMENT/CUSTOM use explicit tiers and fall back to 0 past the
 * end of the configured tier list.
 */
export function computePoints(
  scheme: { type: ScoringSchemeType; config: unknown },
  placement: number,
  participantCount: number
): number {
  const config = (scheme.config as ScoringConfig | null) ?? {}

  switch (scheme.type) {
    case "LINEAR":
      return Math.max(0, participantCount - placement)
    case "WINNER_TAKE_ALL":
      return placement === 1 ? (config.winnerPoints ?? 1) : 0
    case "BONUS_PUNISHMENT":
    case "CUSTOM":
      return config.tiers?.[placement - 1] ?? 0
    default:
      return 0
  }
}

export const SCORING_PRESETS: Record<string, { type: ScoringSchemeType; config: ScoringConfig; label: string }> = {
  linear: { type: "LINEAR", config: {}, label: "Linear (3-2-1-0)" },
  winnerTakeAll: {
    type: "WINNER_TAKE_ALL",
    config: { winnerPoints: 1 },
    label: "Winner-take-all (1-0-0-0)",
  },
  bonusPunishment5320: {
    type: "BONUS_PUNISHMENT",
    config: { tiers: [5, 3, 2, 0] },
    label: "Bonus/punishment (5-3-2-0)",
  },
  bonusPunishment5430: {
    type: "BONUS_PUNISHMENT",
    config: { tiers: [5, 4, 3, 0] },
    label: "Bonus/punishment (5-4-3-0)",
  },
}
