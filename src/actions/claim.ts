"use server"

import { redirect } from "next/navigation"
import { prisma } from "@/lib/db"
import { createClient } from "@/lib/supabase/server"

export async function claimAccount(formData: FormData) {
  const email = (formData.get("email") as string | null)?.trim()
  const password = formData.get("password") as string | null

  if (!email || !password) {
    redirect(`/claim?error=${encodeURIComponent("Email and password are required")}`)
  }

  const supabase = await createClient()
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser()

  if (!authUser) {
    redirect("/login")
  }

  const { error } = await supabase.auth.updateUser({ email, password })

  if (error) {
    redirect(`/claim?error=${encodeURIComponent(error.message)}`)
  }

  // Local dev has email confirmations disabled, so this takes effect
  // immediately. In production (confirmations required) auth.users.email
  // stays pending until the confirmation link is clicked — this sync
  // would need to move to a confirmation callback/webhook at that point.
  await prisma.user.update({
    where: { id: authUser.id },
    data: { email },
  })

  redirect("/organizations?claimed=1")
}
