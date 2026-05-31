import Link from "next/link"
import { Clock3 } from "lucide-react"

import { signInAction } from "@/app/actions/auth"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const params = await searchParams

  return (
    <main className="flex min-h-dvh items-center justify-center bg-sky-50/60 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Clock3 className="size-5" />
          </div>
          <CardTitle className="text-2xl">Sign in to Tempo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {params.missing_env ? (
            <Alert variant="destructive">
              <AlertTitle>Supabase env missing</AlertTitle>
              <AlertDescription>
                Add NEXT_PUBLIC_SUPABASE_URL and
                NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local before
                signing in.
              </AlertDescription>
            </Alert>
          ) : null}
          {params.error ? (
            <Alert variant="destructive">
              <AlertTitle>Sign in failed</AlertTitle>
              <AlertDescription>{params.error}</AlertDescription>
            </Alert>
          ) : null}
          <form action={signInAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" required />
            </div>
            <Button className="w-full" type="submit">
              Sign in
            </Button>
          </form>
          <p className="text-sm text-muted-foreground">
            New here?{" "}
            <Link className="font-medium text-primary" href="/signup">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  )
}
