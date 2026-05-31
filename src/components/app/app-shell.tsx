"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Activity,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  Clock3,
  FileText,
  LayoutDashboard,
  Menu,
  Receipt,
  Settings,
} from "lucide-react"

import { signOutAction } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import type { Tables } from "@/types/database.types"

const primaryNav = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/timesheet", icon: Clock3, label: "Timesheet" },
  { href: "/projects", icon: BriefcaseBusiness, label: "Projects" },
  { href: "/clients", icon: Building2, label: "Clients" },
  { href: "/reports", icon: BarChart3, label: "Reports" },
  { href: "/settings", icon: Settings, label: "Settings" },
]

const secondaryNav = [
  { href: "/expenses", icon: Receipt, label: "Expenses" },
  { href: "/activity", icon: Activity, label: "Activity" },
]

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()

  return (
    <nav className="flex flex-1 flex-col gap-6">
      <div className="space-y-1">
        {primaryNav.map((item) => {
          const Icon = item.icon
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`)

          return (
            <Link
              key={item.href}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                active && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground"
              )}
              href={item.href}
              onClick={onNavigate}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          )
        })}
      </div>
      <div className="space-y-1 border-t pt-4">
        {secondaryNav.map((item) => {
          const Icon = item.icon
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`)

          return (
            <Link
              key={item.href}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground",
                active && "bg-accent text-accent-foreground"
              )}
              href={item.href}
              onClick={onNavigate}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export function AppShell({
  children,
  profile,
  userEmail,
}: {
  children: React.ReactNode
  profile: Tables<"profiles">
  userEmail?: string | null
}) {
  return (
    <div className="min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r bg-sidebar px-3 py-4 lg:flex lg:flex-col">
        <Link className="mb-6 flex items-center gap-2 px-3" href="/dashboard">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Clock3 className="size-5" />
          </span>
          <span className="text-lg font-semibold">Tempo</span>
        </Link>
        <SidebarNav />
        <form action={signOutAction} className="mt-6">
          <Button className="w-full" type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b bg-background/95 px-4 backdrop-blur">
          <div className="flex items-center gap-2">
            <Sheet>
              <SheetTrigger render={<Button size="icon" variant="ghost" className="lg:hidden" />}>
                <Menu className="size-5" />
                <span className="sr-only">Open navigation</span>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-4">
                <Link className="mb-6 flex items-center gap-2" href="/dashboard">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <Clock3 className="size-5" />
                  </span>
                  <span className="text-lg font-semibold">Tempo</span>
                </Link>
                <SidebarNav />
              </SheetContent>
            </Sheet>
            <div>
              <p className="text-sm font-medium">{profile.full_name || "Solo workspace"}</p>
              <p className="text-xs text-muted-foreground">{userEmail}</p>
            </div>
          </div>
          <Button render={<Link href="/reports" />} variant="outline">
            <FileText className="size-4" />
            Export
          </Button>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  )
}
