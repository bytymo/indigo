import { notFound } from "next/navigation"
import { prisma } from "@/lib/db"
import { CreateTournamentForm } from "@/components/create-tournament-form"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default async function NewTournamentPage({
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
  })

  if (!organization) {
    notFound()
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12">
      <Card>
        <CardHeader>
          <CardTitle>Create a tournament</CardTitle>
          <CardDescription>
            You&apos;ll be this tournament&apos;s first admin. You can add
            more admins, players, and captains after it&apos;s created.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <p className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <CreateTournamentForm organizationId={organization.id} />
        </CardContent>
      </Card>
    </div>
  )
}
