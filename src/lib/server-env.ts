import "server-only"

import { getPublicSupabaseEnv } from "@/lib/env"

export function getServiceRoleEnv() {
  const { url } = getPublicSupabaseEnv()
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!serviceRoleKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY")
  }

  return { serviceRoleKey, url }
}
