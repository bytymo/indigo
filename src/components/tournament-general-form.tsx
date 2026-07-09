"use client"

import { updateTournamentGeneral } from "@/actions/tournaments"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { DraftOrderStyle } from "@/generated/prisma/client"

type TournamentDayInfo = { dayNumber: number; label: string | null }

export function TournamentGeneralForm({
  tournamentId,
  name,
  accessCode,
  draftOrderStyle,
  signupStart,
  signupEnd,
  draftDate,
  votingStart,
  votingEnd,
  days,
}: {
  tournamentId: string
  name: string
  accessCode: string
  draftOrderStyle: DraftOrderStyle
  signupStart: string
  signupEnd: string
  draftDate: string
  votingStart: string
  votingEnd: string
  days: TournamentDayInfo[]
}) {
  return (
    <form action={updateTournamentGeneral} className="space-y-8">
      <input type="hidden" name="tournamentId" value={tournamentId} />

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Tournament name</Label>
          <Input id="name" name="name" defaultValue={name} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="accessCode">Access code</Label>
          <Input
            id="accessCode"
            name="accessCode"
            defaultValue={accessCode}
            required
            minLength={4}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="draftOrderStyle">Draft order style</Label>
          <Select name="draftOrderStyle" defaultValue={draftOrderStyle}>
            <SelectTrigger id="draftOrderStyle" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="SNAKE">Snake</SelectItem>
              <SelectItem value="STRAIGHT">Straight (Schoolyard)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="signupStart">Signup opens</Label>
          <Input id="signupStart" name="signupStart" type="date" defaultValue={signupStart} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="signupEnd">Signup closes</Label>
          <Input id="signupEnd" name="signupEnd" type="date" defaultValue={signupEnd} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="draftDate">Draft date</Label>
          <Input id="draftDate" name="draftDate" type="date" defaultValue={draftDate} />
        </div>
        <div aria-hidden />
        <div className="space-y-2">
          <Label htmlFor="votingStart">Voting opens</Label>
          <Input id="votingStart" name="votingStart" type="date" defaultValue={votingStart} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="votingEnd">Voting closes</Label>
          <Input id="votingEnd" name="votingEnd" type="date" defaultValue={votingEnd} />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Tournament days</Label>
        <div className="rounded-md border p-3 text-sm text-muted-foreground">
          {days.map((d) => (
            <div key={d.dayNumber}>
              Day {d.dayNumber}
              {d.label ? ` — ${d.label}` : ""}
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          Editing individual days isn&apos;t supported yet.
        </p>
      </div>

      <Button type="submit">Save changes</Button>
    </form>
  )
}
