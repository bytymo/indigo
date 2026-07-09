"use client"

import { setSlotAssignment } from "@/actions/assignments"

export function SlotAssignmentSelect({
  gameSlotId,
  teamId,
  currentPlayerMembershipId,
  roster,
}: {
  gameSlotId: string
  teamId: string
  currentPlayerMembershipId: string | null
  roster: { id: string; name: string }[]
}) {
  return (
    <form action={setSlotAssignment}>
      <input type="hidden" name="gameSlotId" value={gameSlotId} />
      <input type="hidden" name="teamId" value={teamId} />
      <select
        name="playerMembershipId"
        defaultValue={currentPlayerMembershipId ?? ""}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="w-full rounded-md border bg-background px-2 py-1 text-sm"
      >
        <option value="">— unassigned —</option>
        {roster.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </form>
  )
}
