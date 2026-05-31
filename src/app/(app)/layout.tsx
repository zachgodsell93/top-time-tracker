import { AppShell } from "@/components/app/app-shell"
import { requireUser } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { profile, user } = await requireUser()

  return (
    <AppShell profile={profile} userEmail={user.email}>
      {children}
    </AppShell>
  )
}
