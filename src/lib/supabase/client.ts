"use client"

import { createBrowserClient } from "@supabase/ssr"

import { getPublicSupabaseEnv } from "@/lib/env"
import type { Database } from "@/types/database.types"

export function createClient() {
  const { publishableKey, url } = getPublicSupabaseEnv()

  return createBrowserClient<Database>(url, publishableKey)
}
