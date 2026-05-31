import "server-only"

import { cache } from "react"

import { createServiceRoleClient } from "@/lib/supabase/admin"

export const getSecret = cache(async (name: string) => {
  // Supabase bootstrap credentials are required before the app can reach
  // Supabase. They can be mirrored to Vault, but not sourced from it here.
  const supabase = createServiceRoleClient()
  const { data, error } = await supabase.rpc("get_vault_secret", {
    secret_name: name,
  })

  if (error) {
    throw new Error(`Unable to read Vault secret "${name}": ${error.message}`)
  }

  return data ?? undefined
})
