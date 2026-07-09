"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { createTournament } from "@/actions/tournaments"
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

type Day = { date: string; label: string }

export function CreateTournamentForm({ organizationId }: { organizationId: string }) {
  const [days, setDays] = useState<Day[]>([
    { date: "", label: "Day 1" },
    { date: "", label: "Day 2" },
  ])

  function updateDay(index: number, patch: Partial<Day>) {
    setDays((prev) => prev.map((day, i) => (i === index ? { ...day, ...patch } : day)))
  }

  function addDay() {
    setDays((prev) => [...prev, { date: "", label: `Day ${prev.length + 1}` }])
  }

  function removeDay(index: number) {
    setDays((prev) => prev.filter((_, i) => i !== index))
  }

  return (
    <form action={createTournament} className="space-y-8">
      <input type="hidden" name="organizationId" value={organizationId} />
      <input type="hidden" name="days" value={JSON.stringify(days)} />

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Tournament name</Label>
          <Input id="name" name="name" required autoFocus />
        </div>
        <div className="space-y-2">
          <Label htmlFor="accessCode">Access code</Label>
          <Input
            id="accessCode"
            name="accessCode"
            required
            minLength={4}
            placeholder="e.g. SUMMER26"
          />
          <p className="text-sm text-muted-foreground">
            Players use this to sign up for this tournament.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="draftOrderStyle">Draft order style</Label>
          <Select name="draftOrderStyle" defaultValue="SNAKE">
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
          <Input id="signupStart" name="signupStart" type="date" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="signupEnd">Signup closes</Label>
          <Input id="signupEnd" name="signupEnd" type="date" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="draftDate">Draft date</Label>
          <Input id="draftDate" name="draftDate" type="date" />
        </div>
        <div aria-hidden />
        <div className="space-y-2">
          <Label htmlFor="votingStart">Voting opens</Label>
          <Input id="votingStart" name="votingStart" type="date" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="votingEnd">Voting closes</Label>
          <Input id="votingEnd" name="votingEnd" type="date" />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Tournament days</Label>
          <Button type="button" variant="outline" size="sm" onClick={addDay}>
            <Plus className="size-4" />
            Add day
          </Button>
        </div>
        {days.map((day, index) => (
          <div key={index} className="flex items-center gap-2">
            <Input
              type="date"
              required
              value={day.date}
              onChange={(e) => updateDay(index, { date: e.target.value })}
              className="max-w-48"
            />
            <Input
              placeholder="Label (optional)"
              value={day.label}
              onChange={(e) => updateDay(index, { label: e.target.value })}
            />
            {days.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeDay(index)}
                aria-label="Remove day"
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        ))}
      </div>

      <Button type="submit" className="w-full">
        Create tournament
      </Button>
    </form>
  )
}
