import { requireAnyTournamentAdmin } from "@/lib/auth"
import { prisma } from "@/lib/db"
import { createGame } from "@/actions/games"
import { EditGameDialog } from "@/components/edit-game-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export default async function GameLibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  await requireAnyTournamentAdmin()
  const { error } = await searchParams

  const games = await prisma.game.findMany({ orderBy: { title: "asc" } })

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Game library</h1>
        <p className="text-muted-foreground">
          Shared across every organization — add a game here and it becomes
          eligible for any tournament.
        </p>
      </div>

      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a game</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createGame} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto]">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" name="title" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="consoleTag">Console (optional)</Label>
              <Input id="consoleTag" name="consoleTag" placeholder="e.g. Switch" />
            </div>
            <div className="flex items-end">
              <Button type="submit">Add</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Console</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {games.map((game) => (
                <TableRow key={game.id}>
                  <TableCell className="font-medium">{game.title}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {game.consoleTag ?? "—"}
                  </TableCell>
                  <TableCell>
                    <EditGameDialog
                      id={game.id}
                      title={game.title}
                      consoleTag={game.consoleTag}
                      description={game.description}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
