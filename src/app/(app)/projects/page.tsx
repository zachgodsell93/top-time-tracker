import Link from "next/link"
import { Archive, RotateCcw } from "lucide-react"

import { archiveProjectAction, archiveTaskAction } from "@/app/actions/workspace"
import { ProjectFormDialog } from "@/components/forms/project-form-dialog"
import { TaskFormDialog } from "@/components/forms/task-form-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { requireUser } from "@/lib/auth"
import {
  budgetUsageForProject,
  projectLabel,
  type ClientRow,
  type ProjectRow,
  type TaskRow,
} from "@/lib/workspace"
import type { Tables } from "@/types/database.types"

export default async function ProjectsPage() {
  const { profile, supabase, user } = await requireUser()
  const [
    { data: clientsData },
    { data: projectsData },
    { data: tasksData },
    { data: entriesData },
  ] = await Promise.all([
    supabase.from("clients").select("*").eq("user_id", user.id).order("name"),
    supabase
      .from("projects")
      .select("*, clients(id,name)")
      .eq("user_id", user.id)
      .order("name"),
    supabase.from("tasks").select("*").eq("user_id", user.id).order("name"),
    supabase.from("time_entries").select("*").eq("user_id", user.id),
  ])
  const clients = (clientsData ?? []) as ClientRow[]
  const projects = (projectsData ?? []) as ProjectRow[]
  const tasks = (tasksData ?? []) as TaskRow[]
  const entries = (entriesData ?? []) as Tables<"time_entries">[]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Projects & tasks</h1>
        <p className="text-sm text-muted-foreground">
          Configure billing, budgets, rates, and reusable tasks.
        </p>
      </div>

      <Tabs defaultValue="projects">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <TabsList>
            <TabsTrigger value="projects">Projects</TabsTrigger>
            <TabsTrigger value="tasks">Tasks</TabsTrigger>
          </TabsList>
          <div className="flex gap-2">
            <TaskFormDialog />
            <ProjectFormDialog clients={clients} tasks={tasks} />
          </div>
        </div>

        <TabsContent className="mt-4" value="projects">
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Billing</TableHead>
                    <TableHead>Budget</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {projects.map((project) => {
                    const projectEntries = entries.filter(
                      (entry) => entry.project_id === project.id
                    )
                    const usage = budgetUsageForProject(project, projectEntries, profile)
                    const alert: "destructive" | "secondary" | "outline" =
                      usage.pct >= 100
                        ? "destructive"
                        : usage.pct >= project.budget_alert_pct
                          ? "secondary"
                          : "outline"

                    return (
                      <TableRow key={project.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span
                              className="size-3 rounded-full"
                              style={{ backgroundColor: project.color }}
                            />
                            <Link
                              className="font-medium text-primary hover:underline"
                              href={`/projects/${project.id}`}
                            >
                              {projectLabel(project)}
                            </Link>
                          </div>
                        </TableCell>
                        <TableCell>{project.billing_type.replace("_", " ")}</TableCell>
                        <TableCell className="min-w-52">
                          {project.budget_type === "none" ? (
                            "No budget"
                          ) : (
                            <div className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span>{usage.formattedUsed}</span>
                                <Badge variant={alert}>{usage.pct}%</Badge>
                              </div>
                              <Progress value={Math.min(usage.pct, 100)} />
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={project.archived ? "secondary" : "default"}>
                            {project.archived ? "Archived" : "Active"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <ProjectFormDialog
                              clients={clients}
                              project={project}
                              tasks={tasks}
                            />
                            <form action={archiveProjectAction}>
                              <input name="id" type="hidden" value={project.id} />
                              <input
                                name="archived"
                                type="hidden"
                                value={project.archived ? "false" : "true"}
                              />
                              <Button size="icon-sm" type="submit" variant="ghost">
                                {project.archived ? (
                                  <RotateCcw className="size-4" />
                                ) : (
                                  <Archive className="size-4" />
                                )}
                                <span className="sr-only">
                                  {project.archived ? "Restore" : "Archive"}
                                </span>
                              </Button>
                            </form>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {!projects.length ? (
                    <TableRow>
                      <TableCell className="text-muted-foreground" colSpan={5}>
                        Create a project to start tracking time.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent className="mt-4" value="tasks">
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Default rate</TableHead>
                    <TableHead>Billable</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.map((task) => (
                    <TableRow key={task.id}>
                      <TableCell className="font-medium">{task.name}</TableCell>
                      <TableCell>{task.default_hourly_rate ?? "-"}</TableCell>
                      <TableCell>{task.is_billable_default ? "Yes" : "No"}</TableCell>
                      <TableCell>
                        <Badge variant={task.archived ? "secondary" : "default"}>
                          {task.archived ? "Archived" : "Active"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <TaskFormDialog task={task} />
                          <form action={archiveTaskAction}>
                            <input name="id" type="hidden" value={task.id} />
                            <input
                              name="archived"
                              type="hidden"
                              value={task.archived ? "false" : "true"}
                            />
                            <Button size="icon-sm" type="submit" variant="ghost">
                              {task.archived ? (
                                <RotateCcw className="size-4" />
                              ) : (
                                <Archive className="size-4" />
                              )}
                              <span className="sr-only">
                                {task.archived ? "Restore" : "Archive"}
                              </span>
                            </Button>
                          </form>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!tasks.length ? (
                    <TableRow>
                      <TableCell className="text-muted-foreground" colSpan={5}>
                        Add reusable tasks such as Development, Design, or Meeting.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
