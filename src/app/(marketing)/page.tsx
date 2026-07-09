import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function MarketingHomePage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 p-6 text-center">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Indigo</h1>
        <p className="text-muted-foreground">
          Run your group&apos;s game tournaments — draft, vote, assign, and
          score, all in one place.
        </p>
      </div>
      <div className="flex flex-col items-center gap-3">
        <Button asChild size="lg">
          <Link href="/join">Have an access code? Join a tournament</Link>
        </Button>
        <div className="flex gap-3">
          <Button asChild variant="outline">
            <Link href="/signup">Sign up</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/login">Log in</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
