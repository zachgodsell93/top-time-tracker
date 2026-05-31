import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

import { getPublicSupabaseEnv } from "@/lib/env"
import type { Database } from "@/types/database.types"

export async function createClient() {
  const cookieStore = await cookies()
  const { publishableKey, url } = getPublicSupabaseEnv()

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, options, value }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // Server Components cannot set cookies. The proxy refreshes sessions.
        }
      },
    },
  })
}
