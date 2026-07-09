import type { DraftOrderStyle } from "@/generated/prisma/client"

/**
 * SNAKE reverses the pick order every other round (1-2-3-4, 4-3-2-1, ...);
 * STRAIGHT (schoolyard) keeps the same order every round.
 */
export function getPickOrderForRound(
  baseOrder: string[],
  round: number,
  style: DraftOrderStyle
): string[] {
  if (style === "STRAIGHT") return baseOrder
  return round % 2 === 1 ? baseOrder : [...baseOrder].reverse()
}

export function getCurrentRound(baseOrder: string[], picksMade: number): number {
  if (baseOrder.length === 0) return 1
  return Math.floor(picksMade / baseOrder.length) + 1
}

/** Team id whose turn it is right now, given how many picks have been made so far. */
export function getCurrentPickTeamId(
  baseOrder: string[],
  picksMade: number,
  style: DraftOrderStyle
): string | null {
  if (baseOrder.length === 0) return null
  const round = getCurrentRound(baseOrder, picksMade)
  const indexInRound = picksMade % baseOrder.length
  const order = getPickOrderForRound(baseOrder, round, style)
  return order[indexInRound]
}
