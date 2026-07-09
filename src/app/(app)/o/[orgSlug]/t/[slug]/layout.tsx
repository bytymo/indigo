import Link from "next/link"
import { notFound } from "next/navigation"
import { getTournamentByOrgAndSlug } from "@/lib/tournaments"
import { requireTournamentRole } from "@/lib/auth"
import { Button } from "@/components/ui/button"

export default async function TournamentLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ orgSlug: string; slug: string }>
}) {
  const { orgSlug, slug } = await params
  const result = await getTournamentByOrgAndSlug(orgSlug, slug)

  if (!result) {
    notFound()
  }

  const { organization, tournament } = result
  const membership = await requireTournamentRole(tournament.id, [
    "ADMIN",
    "CAPTAIN",
    "PLAYER",
  ])

  const basePath = `/o/${organization.slug}/t/${tournament.slug}`

  return (
    <div>
      <div className="border-b bg-muted/30">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-sm text-muted-foreground">{organization.name}</p>
            <h1 className="text-xl font-semibold">{tournament.name}</h1>
          </div>
          <nav className="flex gap-1">
            <Button asChild variant="ghost" size="sm">
              <Link href={basePath}>Overview</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`${basePath}/roster`}>Roster</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`${basePath}/draft`}>Draft</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`${basePath}/vote`}>Vote</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`${basePath}/assignments`}>Assignments</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`${basePath}/live`}>Live</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href={`${basePath}/chat`}>Chat</Link>
            </Button>
            {membership.role === "ADMIN" && (
              <Button asChild variant="ghost" size="sm">
                <Link href={`${basePath}/setup`}>Setup</Link>
              </Button>
            )}
          </nav>
        </div>
      </div>
      <div className="mx-auto max-w-4xl">{children}</div>
    </div>
  )
}
