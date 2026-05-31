import Link from "next/link"
import { notFound } from "next/navigation"

import { ProjectFormDialog } from "@/components/forms/project-form-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireUser } from "@/lib/auth"
import { budgetUsageForProject, type ClientRow, type ProjectRow } from "@/lib/workspace"
import type { Tables } from "@/types/database.types"

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { profile, supabase, user } = await requireUser()
  const [{ data: client }, { data: projectsData }, { data: tasksData }, { data: entriesData }] =
    await Promise.all([
      supabase
        .from("clients")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("projects")
        .select("*, clients(id,name)")
        .eq("client_id", id)
        .eq("user_id", user.id)
        .order("name"),
      supabase.from("tasks").select("*").eq("user_id", user.id).order("name"),
      supabase.from("time_entries").select("*").eq("user_id", user.id),
    ])

  if (!client) {
    notFound()
  }

  const projects = (projectsData ?? []) as ProjectRow[]
  const tasks = (tasksData ?? []) as Tables<"tasks">[]
  const entries = (entriesData ?? []) as Tables<"time_entries">[]

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Button render={<Link href="/clients" />} size="sm" variant="ghost">
            Back to clients
          </Button>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            {(client as ClientRow).name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {(client as ClientRow).contact_name || "No contact"} -{" "}
            {(client as ClientRow).email || "No email"}
          </p>
        </div>
        <ProjectFormDialog
          clients={[client as ClientRow]}
          tasks={tasks}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Associated projects</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Billing</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((project) => {
                const usage = budgetUsageForProject(
                  project,
                  entries.filter((entry) => entry.project_id === project.id),
                  profile
                )

                return (
                  <TableRow key={project.id}>
                    <TableCell>
                      <Link
                        className="font-medium text-primary hover:underline"
                        href={`/projects/${project.id}`}
                      >
                        {project.name}
                      </Link>
                    </TableCell>
                    <TableCell>{project.billing_type.replace("_", " ")}</TableCell>
                    <TableCell>
                      {project.budget_type === "none"
                        ? "No budget"
                        : `${usage.pct}% used`}
                    </TableCell>
                    <TableCell>
                      <Badge variant={project.archived ? "secondary" : "default"}>
                        {project.archived ? "Archived" : "Active"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                )
              })}
              {!projects.length ? (
                <TableRow>
                  <TableCell className="text-muted-foreground" colSpan={4}>
                    No projects for this client yet.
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
