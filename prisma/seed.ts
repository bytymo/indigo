import { PrismaClient } from "../src/generated/prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const STARTER_GAMES: { title: string; consoleTag: string }[] = [
  { title: "Mario Kart 8 Deluxe", consoleTag: "Switch" },
  { title: "Super Smash Bros. Ultimate", consoleTag: "Switch" },
  { title: "Mario Party Superstars", consoleTag: "Switch" },
  { title: "Halo 3", consoleTag: "Xbox" },
  { title: "Tekken 8", consoleTag: "PS5" },
  { title: "Street Fighter 6", consoleTag: "PS5" },
  { title: "EA Sports FC 25", consoleTag: "PS5" },
  { title: "NBA 2K25", consoleTag: "PS5" },
  { title: "Rocket League", consoleTag: "PC" },
  { title: "Fall Guys", consoleTag: "PC" },
  { title: "Gang Beasts", consoleTag: "PC" },
  { title: "Overcooked! 2", consoleTag: "Switch" },
  { title: "Jackbox Party Pack 10", consoleTag: "PC" },
  { title: "Golf With Your Friends", consoleTag: "PC" },
]

async function main() {
  const existing = await prisma.game.count()
  if (existing > 0) {
    console.log(`Game library already has ${existing} games, skipping seed.`)
    return
  }

  await prisma.game.createMany({ data: STARTER_GAMES })
  console.log(`Seeded ${STARTER_GAMES.length} games into the global library.`)
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
