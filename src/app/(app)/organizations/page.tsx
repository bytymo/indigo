import Link from "next/link"
import { requireUser } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default async function OrganizationsPage() {
  const user = await requireUser()

  const memberships = await prisma.organizationMembership.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    include: { organization: true },
    orderBy: { joinedAt: "asc" },
  })

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Your organizations
          </h1>
          <p className="text-muted-foreground">
            Each one runs its own tournaments and roster.
          </p>
        </div>
        <Button asChild>
          <Link href="/organizations/new">New organization</Link>
        </Button>
      </div>

      {memberships.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            You&apos;re not part of any organization yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {memberships.map((m) => (
            <Link key={m.id} href={`/o/${m.organization.slug}`}>
              <Card className="transition-colors hover:bg-muted/50">
                <CardHeader>
                  <CardTitle>{m.organization.name}</CardTitle>
                  <CardDescription>Your role: {m.role}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
