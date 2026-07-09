"use client"

import { useState } from "react"
import { assignCaptain } from "@/actions/teams"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function PromoteCaptainDialog({
  tournamentId,
  membershipId,
  playerName,
}: {
  tournamentId: string
  membershipId: string
  playerName: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Make captain
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Make {playerName} a captain</DialogTitle>
        </DialogHeader>
        <form action={assignCaptain} className="space-y-4">
          <input type="hidden" name="tournamentId" value={tournamentId} />
          <input type="hidden" name="membershipId" value={membershipId} />
          <div className="space-y-2">
            <Label htmlFor={`team-name-${membershipId}`}>Team name</Label>
            <Input
              id={`team-name-${membershipId}`}
              name="teamName"
              required
              defaultValue={`Team ${playerName}`}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`team-color-${membershipId}`}>Team color</Label>
            <Input
              id={`team-color-${membershipId}`}
              name="teamColor"
              type="color"
              defaultValue="#6366f1"
              className="h-10 w-20 p-1"
            />
          </div>
          <DialogFooter>
            <Button type="submit">Create team</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
