import { createServerClient } from "@supabase/ssr"
import { type NextRequest, NextResponse } from "next/server"

import { hasPublicSupabaseEnv } from "@/lib/env"
import type { Database } from "@/types/database.types"

const PUBLIC_PATHS = ["/", "/login", "/signup", "/auth/callback"]

function isPublicPath(pathname: string) {
  return (
    PUBLIC_PATHS.includes(pathname) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon")
  )
}

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request })

  if (!hasPublicSupabaseEnv()) {
    if (isPublicPath(request.nextUrl.pathname)) {
      return response
    }

    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("missing_env", "1")
    return NextResponse.redirect(url)
  }

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, options, value }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user && !isPublicPath(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("next", request.nextUrl.pathname)
    return NextResponse.redirect(url)
  }

  if (user && ["/", "/login", "/signup"].includes(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = "/dashboard"
    return NextResponse.redirect(url)
  }

  return response
}
