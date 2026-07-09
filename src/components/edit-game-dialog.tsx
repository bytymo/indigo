"use client"

import { useState } from "react"
import { Pencil } from "lucide-react"
import { updateGame } from "@/actions/games"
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
import { Textarea } from "@/components/ui/textarea"

export function EditGameDialog({
  id,
  title,
  consoleTag,
  description,
}: {
  id: string
  title: string
  consoleTag: string | null
  description: string | null
}) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Edit game">
          <Pencil className="size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit game</DialogTitle>
        </DialogHeader>
        <form action={updateGame} className="space-y-4">
          <input type="hidden" name="id" value={id} />
          <div className="space-y-2">
            <Label htmlFor={`edit-title-${id}`}>Title</Label>
            <Input id={`edit-title-${id}`} name="title" defaultValue={title} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`edit-console-${id}`}>Console (optional)</Label>
            <Input
              id={`edit-console-${id}`}
              name="consoleTag"
              defaultValue={consoleTag ?? ""}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`edit-description-${id}`}>Description (optional)</Label>
            <Textarea
              id={`edit-description-${id}`}
              name="description"
              defaultValue={description ?? ""}
            />
          </div>
          <DialogFooter>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
