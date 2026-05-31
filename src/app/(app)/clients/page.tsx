import Link from "next/link"
import { Archive, RotateCcw } from "lucide-react"

import { archiveClientAction } from "@/app/actions/workspace"
import { ClientFormDialog } from "@/components/forms/client-form-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireUser } from "@/lib/auth"
import type { ClientRow } from "@/lib/workspace"

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const params = await searchParams
  const includeArchived = params.archived === "1"
  const { supabase, user } = await requireUser()
  const { data } = await supabase
    .from("clients")
    .select("*")
    .eq("user_id", user.id)
    .order("name")

  const clients = ((data ?? []) as ClientRow[]).filter(
    (client) => includeArchived || !client.archived
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Clients</h1>
          <p className="text-sm text-muted-foreground">
            Manage client records and archive inactive accounts.
          </p>
        </div>
        <div className="flex gap-2">
          <Button render={<Link href={includeArchived ? "/clients" : "/clients?archived=1"} />} variant="outline">
            {includeArchived ? "Hide archived" : "Show archived"}
          </Button>
          <ClientFormDialog />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Client list</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Currency</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.map((client) => (
                <TableRow key={client.id}>
                  <TableCell>
                    <Link
                      className="font-medium text-primary hover:underline"
                      href={`/clients/${client.id}`}
                    >
                      {client.name}
                    </Link>
                  </TableCell>
                  <TableCell>{client.contact_name || "-"}</TableCell>
                  <TableCell>{client.email || "-"}</TableCell>
                  <TableCell>{client.currency}</TableCell>
                  <TableCell>
                    <Badge variant={client.archived ? "secondary" : "default"}>
                      {client.archived ? "Archived" : "Active"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <ClientFormDialog client={client} />
                      <form action={archiveClientAction}>
                        <input name="id" type="hidden" value={client.id} />
                        <input
                          name="archived"
                          type="hidden"
                          value={client.archived ? "false" : "true"}
                        />
                        <Button size="icon-sm" type="submit" variant="ghost">
                          {client.archived ? (
                            <RotateCcw className="size-4" />
                          ) : (
                            <Archive className="size-4" />
                          )}
                          <span className="sr-only">
                            {client.archived ? "Restore client" : "Archive client"}
                          </span>
                        </Button>
                      </form>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!clients.length ? (
                <TableRow>
                  <TableCell className="text-muted-foreground" colSpan={6}>
                    No clients yet.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
