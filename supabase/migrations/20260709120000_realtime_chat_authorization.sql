-- Realtime Broadcast Authorization for tournament-scoped private channels.
-- Servers publish via the service-role client (bypasses RLS entirely);
-- this policy only governs which authenticated browser clients may
-- *receive* broadcasts on a `tournament:{id}:chat` channel — enforcing
-- "only active members of that tournament can subscribe" per the
-- architecture plan's decision #2, without opening RLS on app tables.
-- Prisma-created tables never picked up Supabase's default grants for the
-- `authenticated` role, so the RLS policy below would otherwise be
-- unreachable (checked, but blocked at the grant level first). This only
-- allows SELECT — no write access — and `realtime.topic()` is null outside
-- an actual Realtime authorization check, so this can't be used to read
-- this table generally via PostgREST; it's live only for this check.
grant select on "TournamentMembership" to authenticated;

alter table realtime.messages enable row level security;

create policy "tournament members receive their tournament's chat broadcasts"
on realtime.messages
for select
to authenticated
using (
  exists (
    select 1
    from "TournamentMembership" tm
    where tm."userId" = auth.uid()
      and tm."status" = 'ACTIVE'
      and realtime.topic() = 'tournament:' || tm."tournamentId" || ':chat'
  )
);
