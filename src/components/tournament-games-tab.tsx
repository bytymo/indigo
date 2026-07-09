import { prisma } from "@/lib/db"
import { addTournamentGame, removeTournamentGame } from "@/actions/tournament-games"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { X } from "lucide-react"

export async function TournamentGamesTab({ tournamentId }: { tournamentId: string }) {
  const [tournamentGames, allGames] = await Promise.all([
    prisma.tournamentGame.findMany({
      where: { tournamentId },
      include: { game: true },
      orderBy: { game: { title: "asc" } },
    }),
    prisma.game.findMany({ orderBy: { title: "asc" } }),
  ])

  const selectedGameIds = new Set(tournamentGames.map((tg) => tg.gameId))
  const availableGames = allGames.filter((g) => !selectedGameIds.has(g.id))

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-0">
          {tournamentGames.length === 0 ? (
            <p className="p-6 text-center text-muted-foreground">
              No games added yet.
            </p>
          ) : (
            <ul className="divide-y">
              {tournamentGames.map((tg) => (
                <li
                  key={tg.id}
                  className="flex items-center justify-between px-4 py-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{tg.game.title}</span>
                    {tg.game.consoleTag && (
                      <span className="text-sm text-muted-foreground">
                        {tg.game.consoleTag}
                      </span>
                    )}
                    <Badge variant="secondary">
                      {tg.format === "BRACKET_4" ? "4-team bracket" : "Placement"}
                    </Badge>
                  </div>
                  <form action={removeTournamentGame}>
                    <input type="hidden" name="tournamentGameId" value={tg.id} />
                    <Button
                      type="submit"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove ${tg.game.title}`}
                    >
                      <X className="size-4" />
                    </Button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {availableGames.length > 0 && (
        <form
          action={addTournamentGame}
          className="flex flex-wrap items-end gap-3"
        >
          <input type="hidden" name="tournamentId" value={tournamentId} />
          <div className="min-w-48 flex-1 space-y-2">
            <label className="text-sm font-medium">Game</label>
            <Select name="gameId" required>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a game" />
              </SelectTrigger>
              <SelectContent>
                {availableGames.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.title}
                    {g.consoleTag ? ` (${g.consoleTag})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Format</label>
            <Select name="format" defaultValue="PLACEMENT">
              <SelectTrigger className="w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PLACEMENT">Placement</SelectItem>
                <SelectItem value="BRACKET_4">4-team bracket</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit">Add game</Button>
        </form>
      )}
    </div>
  )
}
