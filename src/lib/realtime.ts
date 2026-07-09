import { createAdminClient } from "@/lib/supabase/admin"
import { tournamentChatTopic } from "@/lib/realtime-topics"

/**
 * Publishes a Realtime broadcast event from trusted server code, after the
 * triggering write has already committed via Prisma. Uses the service-role
 * client so it never depends on (or is blocked by) the RLS authorization
 * policy that gates which browser clients may *receive* on this channel.
 */
export async function publishToTournamentChat(
  tournamentId: string,
  event: string,
  payload: unknown
) {
  const supabase = createAdminClient()
  const channel = supabase.channel(tournamentChatTopic(tournamentId), {
    config: { private: true },
  })
  await channel.httpSend(event, payload)
  await supabase.removeChannel(channel)
}
