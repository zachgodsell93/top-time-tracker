import "server-only"

import { cache } from "react"

import { createServiceRoleClient } from "@/lib/supabase/admin"

type VaultSecretResult = {
  data: { decrypted_secret: string } | null
  error: { message: string } | null
}

type VaultQuery = {
  eq: (column: string, value: string) => {
    maybeSingle: () => Promise<VaultSecretResult>
  }
}

type VaultTable = {
  select: (columns: string) => VaultQuery
}

type VaultSchema = {
  from: (table: "decrypted_secrets") => VaultTable
}

type VaultCapableClient = {
  schema: (schema: "vault") => VaultSchema
}

export const getSecret = cache(async (name: string) => {
  // Supabase bootstrap credentials intentionally cannot live in Vault:
  // NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and
  // SUPABASE_SERVICE_ROLE_KEY are required before the app can reach Supabase.
  const supabase = createServiceRoleClient() as unknown as VaultCapableClient
  const vault = supabase.schema("vault")
  const { data, error } = await vault
    .from("decrypted_secrets")
    .select("decrypted_secret")
    .eq("name", name)
    .maybeSingle()

  if (error) {
    throw new Error(`Unable to read Vault secret "${name}": ${error.message}`)
  }

  return data?.decrypted_secret as string | undefined
})
