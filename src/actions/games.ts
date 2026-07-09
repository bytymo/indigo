"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireAnyTournamentAdmin } from "@/lib/auth"

export async function createGame(formData: FormData) {
  await requireAnyTournamentAdmin()

  const title = (formData.get("title") as string | null)?.trim()
  const consoleTag = (formData.get("consoleTag") as string | null)?.trim()
  const description = (formData.get("description") as string | null)?.trim()

  if (!title) {
    redirect(`/admin/games?error=${encodeURIComponent("Title is required")}`)
  }

  await prisma.game.create({
    data: {
      title,
      consoleTag: consoleTag || null,
      description: description || null,
    },
  })

  revalidatePath("/admin/games")
}

export async function updateGame(formData: FormData) {
  await requireAnyTournamentAdmin()

  const id = formData.get("id") as string
  const title = (formData.get("title") as string | null)?.trim()
  const consoleTag = (formData.get("consoleTag") as string | null)?.trim()
  const description = (formData.get("description") as string | null)?.trim()

  if (!id || !title) {
    redirect(`/admin/games?error=${encodeURIComponent("Title is required")}`)
  }

  await prisma.game.update({
    where: { id },
    data: {
      title,
      consoleTag: consoleTag || null,
      description: description || null,
    },
  })

  revalidatePath("/admin/games")
}
