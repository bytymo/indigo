import { createClient as createSupabaseClient } from "@supabase/supabase-js"

/**
 * Service-role client for trusted server-only use (publishing Realtime
 * broadcasts, etc). Bypasses RLS entirely — never import this from a
 * Client Component or expose its key to the browser.
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}
