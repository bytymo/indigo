import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export default async function OrganizationDashboardPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>
}) {
  const { orgSlug } = await params

  const organization = await prisma.organization.findUnique({
    where: { slug: orgSlug },
    include: {
      tournaments: { orderBy: { createdAt: "desc" } },
      memberships: {
        where: { status: "ACTIVE" },
        include: { user: true },
        orderBy: { joinedAt: "asc" },
      },
    },
  })

  if (!organization) {
    notFound()
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {organization.name}
        </h1>
        <p className="text-muted-foreground">
          {organization.memberships.length} member
          {organization.memberships.length === 1 ? "" : "s"}
        </p>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">Tournaments</h2>
          <Button asChild size="sm">
            <Link href={`/o/${organization.slug}/tournaments/new`}>
              New tournament
            </Link>
          </Button>
        </div>
        {organization.tournaments.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No tournaments yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-3">
            {organization.tournaments.map((t) => (
              <Link key={t.id} href={`/o/${organization.slug}/t/${t.slug}`}>
                <Card className="transition-colors hover:bg-muted/50">
                  <CardHeader>
                    <CardTitle>{t.name}</CardTitle>
                    <CardDescription>{t.phase}</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Members</h2>
        <Card>
          <CardContent className="divide-y py-0">
            {organization.memberships.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between py-3"
              >
                <div>
                  <p className="font-medium">
                    {m.user.name ?? m.user.email}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {m.user.email}
                  </p>
                </div>
                <Badge variant={m.role === "OWNER" ? "default" : "secondary"}>
                  {m.role}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
