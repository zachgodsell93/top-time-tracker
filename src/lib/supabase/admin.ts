import "server-only"

import { createClient as createSupabaseClient } from "@supabase/supabase-js"

import { getServiceRoleEnv } from "@/lib/server-env"
import type { Database } from "@/types/database.types"

export function createServiceRoleClient() {
  const { serviceRoleKey, url } = getServiceRoleEnv()

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
