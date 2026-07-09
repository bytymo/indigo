"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { requireUser } from "@/lib/auth"

export async function markInboxItemRead(formData: FormData) {
  const itemId = formData.get("itemId") as string
  if (!itemId) {
    redirect("/inbox")
  }

  const user = await requireUser()
  const item = await prisma.inboxItem.findUnique({ where: { id: itemId } })

  if (!item || item.recipientUserId !== user.id) {
    redirect("/inbox")
  }

  if (!item.readAt) {
    await prisma.inboxItem.update({ where: { id: itemId }, data: { readAt: new Date() } })
  }

  redirect(item.link ?? "/inbox")
}

export async function markAllInboxItemsRead() {
  const user = await requireUser()

  await prisma.inboxItem.updateMany({
    where: { recipientUserId: user.id, readAt: null },
    data: { readAt: new Date() },
  })

  revalidatePath("/inbox")
}
