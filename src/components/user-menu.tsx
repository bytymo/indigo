"use client"

import Link from "next/link"
import { signOut } from "@/actions/auth"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function UserMenu({
  name,
  username,
  email,
  avatarUrl,
}: {
  name: string | null
  username: string | null
  email: string | null
  avatarUrl: string | null
}) {
  const displayLabel = name ?? username ?? email ?? "Guest"
  const initial = displayLabel.charAt(0).toUpperCase()
  const isGuest = !email

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="outline-none">
        <Avatar className="size-8">
          {avatarUrl && <AvatarImage src={avatarUrl} alt={displayLabel} />}
          <AvatarFallback>{initial}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="max-w-48 truncate font-normal text-muted-foreground">
          {isGuest ? `${displayLabel} (guest)` : displayLabel}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isGuest && (
          <>
            <DropdownMenuItem asChild>
              <Link href="/claim">Save your progress</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem asChild>
          <Link href="/inbox">Inbox</Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/admin/games">Game library</Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild variant="destructive">
          <form action={signOut} className="w-full">
            <button type="submit" className="w-full text-left">
              Sign out
            </button>
          </form>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
