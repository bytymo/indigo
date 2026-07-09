import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import { getOrganizationMembership } from "@/lib/auth"
import { inviteToOrganization } from "@/actions/invites"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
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

export default async function OrganizationDashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { orgSlug } = await params
  const { error } = await searchParams

  const organization = await prisma.organization.findUnique({
    where: { slug: orgSlug },
    include: {
      tournaments: { orderBy: { createdAt: "desc" } },
      memberships: {
        where: { status: "ACTIVE" },
        include: { user: true },
        orderBy: { joinedAt: "asc" },
      },
      invites: {
        where: { status: "PENDING", scope: "ORGANIZATION" },
        orderBy: { createdAt: "desc" },
      },
    },
  })

  if (!organization) {
    notFound()
  }

  const viewerMembership = await getOrganizationMembership(organization.id)
  const isOwner = viewerMembership?.role === "OWNER"

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {organization.name}
          </h1>
          <p className="text-muted-foreground">
            {organization.memberships.length} member
            {organization.memberships.length === 1 ? "" : "s"}
          </p>
        </div>
        <Link
          href={`/o/${organization.slug}/hall-of-fame`}
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Hall of Fame
        </Link>
      </div>

      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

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
                    {m.user.name ?? m.user.username ?? m.user.email ?? "Unnamed"}
                  </p>
                  {m.user.email && (
                    <p className="text-sm text-muted-foreground">{m.user.email}</p>
                  )}
                </div>
                <Badge variant={m.role === "OWNER" ? "default" : "secondary"}>
                  {m.role}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {isOwner && (
          <>
            {organization.invites.length > 0 && (
              <Card>
                <CardContent className="divide-y py-0">
                  {organization.invites.map((invite) => (
                    <div
                      key={invite.id}
                      className="flex items-center justify-between py-3 text-sm text-muted-foreground"
                    >
                      <span>
                        Pending: {invite.email ?? invite.username} ({invite.orgRole})
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Invite a member</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  action={inviteToOrganization}
                  className="flex flex-wrap items-end gap-3"
                >
                  <input type="hidden" name="organizationId" value={organization.id} />
                  <div className="min-w-48 flex-1 space-y-2">
                    <Label htmlFor="identifier">Email or username</Label>
                    <Input id="identifier" name="identifier" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Select name="role" defaultValue="MEMBER">
                      <SelectTrigger id="role" className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MEMBER">Member</SelectItem>
                        <SelectItem value="OWNER">Owner</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit">Invite</Button>
                </form>
              </CardContent>
            </Card>
          </>
        )}
      </section>
    </div>
  )
}
