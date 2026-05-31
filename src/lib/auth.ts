import { redirect } from "next/navigation"

import { createClient } from "@/lib/supabase/server"
import type { Tables } from "@/types/database.types"

export async function getSessionUser() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return { supabase, user }
}

export async function requireUser() {
  const { supabase, user } = await getSessionUser()

  if (!user) {
    redirect("/login")
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle()

  if (!profile) {
    await supabase.from("profiles").upsert({ id: user.id })

    const { data: createdProfile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    return {
      profile: createdProfile as Tables<"profiles">,
      supabase,
      user,
    }
  }

  return { profile, supabase, user }
}
