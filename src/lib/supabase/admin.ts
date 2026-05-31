import "server-only"

import type { WebSocketLikeConstructor } from "@supabase/realtime-js"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import WebSocket from "ws"

import { getServiceRoleEnv } from "@/lib/server-env"
import type { Database } from "@/types/database.types"

const WebSocketTransport = WebSocket as unknown as WebSocketLikeConstructor

export function createServiceRoleClient() {
  const { serviceRoleKey, url } = getServiceRoleEnv()

  return createSupabaseClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    realtime: {
      transport: WebSocketTransport,
    },
  })
}
