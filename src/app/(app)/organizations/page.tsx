import Link from "next/link"
import { requireUser } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { getPendingInvitesForCurrentUser } from "@/lib/invites"
import { acceptInvite, declineInvite } from "@/actions/invites"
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

  const [memberships, pendingInvites] = await Promise.all([
    prisma.organizationMembership.findMany({
      where: { userId: user.id, status: "ACTIVE" },
      include: { organization: true },
      orderBy: { joinedAt: "asc" },
    }),
    getPendingInvitesForCurrentUser(),
  ])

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

      {pendingInvites.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Pending invites
          </h2>
          <div className="grid gap-3">
            {pendingInvites.map((invite) => (
              <Card key={invite.id}>
                <CardContent className="flex items-center justify-between py-4">
                  <div>
                    <p className="font-medium">{invite.organization.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Invited as {invite.orgRole} by{" "}
                      {invite.invitedBy.name ?? invite.invitedBy.email}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <form action={declineInvite}>
                      <input type="hidden" name="inviteId" value={invite.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        Decline
                      </Button>
                    </form>
                    <form action={acceptInvite}>
                      <input type="hidden" name="inviteId" value={invite.id} />
                      <Button type="submit" size="sm">
                        Accept
                      </Button>
                    </form>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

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
