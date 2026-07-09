import Link from "next/link"
import { joinTournamentWithCode } from "@/actions/join"
import { getCurrentUser } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; accessCode?: string }>
}) {
  const { error, accessCode } = await searchParams
  const currentUser = await getCurrentUser()
  const currentLabel = currentUser?.name ?? currentUser?.username ?? currentUser?.email

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Join a tournament</CardTitle>
        <CardDescription>
          {currentLabel
            ? `Enter the access code your organizer shared with you. You'll join as ${currentLabel}.`
            : "Enter the access code your organizer shared with you. No account needed to get started."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <form action={joinTournamentWithCode} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="accessCode">Access code</Label>
            <Input
              id="accessCode"
              name="accessCode"
              required
              defaultValue={accessCode}
              autoFocus
            />
          </div>
          {!currentUser && (
            <div className="space-y-2">
              <Label htmlFor="displayName">Display name</Label>
              <Input
                id="displayName"
                name="displayName"
                placeholder="What should we call you?"
              />
              <p className="text-xs text-muted-foreground">
                This is how you&apos;ll show up to your team — no email
                required. You can add an account later to keep your history
                across devices.
              </p>
            </div>
          )}
          <Button type="submit" className="w-full">
            Join
          </Button>
        </form>
      </CardContent>
      {!currentUser && (
        <CardFooter className="justify-center text-sm text-muted-foreground">
          Prefer a full account?&nbsp;
          <Link href="/signup" className="underline underline-offset-4">
            Sign up
          </Link>
        </CardFooter>
      )}
    </Card>
  )
}
