/**
 * Pure channel-topic naming, safe to import from both server code and
 * Client Components. Keep this file free of server-only imports (like the
 * service-role client) so client bundles never risk pulling those in.
 */
export function tournamentChatTopic(tournamentId: string) {
  return `tournament:${tournamentId}:chat`
}
