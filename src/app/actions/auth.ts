"use server"

import { redirect } from "next/navigation"
import { z } from "zod"

import { createClient } from "@/lib/supabase/server"

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

const signupSchema = credentialsSchema.extend({
  full_name: z.string().trim().optional(),
})

export async function signInAction(formData: FormData) {
  const values = credentialsSchema.parse(Object.fromEntries(formData))
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(values)

  if (error) {
    redirect(`/login?error=${encodeURIComponent(error.message)}`)
  }

  redirect("/dashboard")
}

export async function signUpAction(formData: FormData) {
  const values = signupSchema.parse(Object.fromEntries(formData))
  const supabase = await createClient()
  const { error } = await supabase.auth.signUp({
    email: values.email,
    options: {
      data: {
        full_name: values.full_name,
      },
    },
    password: values.password,
  })

  if (error) {
    redirect(`/signup?error=${encodeURIComponent(error.message)}`)
  }

  redirect("/dashboard")
}

export async function signOutAction() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}
