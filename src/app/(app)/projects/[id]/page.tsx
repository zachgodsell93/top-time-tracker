import Link from "next/link"
import { notFound } from "next/navigation"
import { Trash2 } from "lucide-react"

import {
  removeProjectTaskAction,
  upsertProjectTaskAction,
} from "@/app/actions/workspace"
import { ManualEntryDialog } from "@/components/forms/manual-entry-dialog"
import { ProjectFormDialog } from "@/components/forms/project-form-dialog"
import { ProjectTaskAssignmentForm } from "@/components/forms/project-task-assignment-form"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { requireUser } from "@/lib/auth"
import {
  buildPickerOptions,
  budgetUsageForProject,
  projectLabel,
  type ClientRow,
  type ProjectRow,
  type ProjectTaskRow,
  type TaskRow,
  type TimeEntryRow,
} from "@/lib/workspace"
import { formatCurrency, formatDuration } from "@/lib/time"
import type { Tables } from "@/types/database.types"

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { profile, supabase, user } = await requireUser()
  const [
    { data: projectData },
    { data: clientsData },
    { data: tasksData },
    { data: projectTasksData },
    { data: entriesData },
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("*, clients(id,name)")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase.from("clients").select("*").eq("user_id", user.id).order("name"),
    supabase.from("tasks").select("*").eq("user_id", user.id).order("name"),
    supabase
      .from("project_tasks")
      .select("*, tasks(*)")
      .eq("project_id", id),
    supabase
      .from("time_entries")
      .select("*, projects(*, clients(id,name)), tasks(*)")
      .eq("user_id", user.id)
      .eq("project_id", id)
      .order("spent_date", { ascending: false }),
  ])

  if (!projectData) {
    notFound()
  }

  const project = projectData as ProjectRow
  const clients = (clientsData ?? []) as ClientRow[]
  const tasks = (tasksData ?? []) as TaskRow[]
  const projectTasks = (projectTasksData ?? []) as ProjectTaskRow[]
  const entries = (entriesData ?? []) as TimeEntryRow[]
  const pickerProjectTasks = projectTasks.map((link) => ({
    ...link,
    task_id: link.task_id,
  })) as Tables<"project_tasks">[]
  const { projectOptions, taskOptions } = buildPickerOptions(
    [project],
    tasks,
    pickerProjectTasks
  )
  const usage = budgetUsageForProject(project, entries, profile)
  const usageVariant = usage.pct >= 100 ? "destructive" : "secondary"

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <Button render={<Link href="/projects" />} size="sm" variant="ghost">
            Back to projects
          </Button>
          <div className="mt-2 flex items-center gap-3">
            <span
              className="size-4 rounded-full"
              style={{ backgroundColor: project.color }}
            />
            <h1 className="text-2xl font-semibold tracking-tight">
              {projectLabel(project)}
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Rate changes apply to new entries only; past entries keep their
            hourly rate snapshot.
          </p>
        </div>
        <div className="flex gap-2">
          <ManualEntryDialog projects={projectOptions} tasks={taskOptions} />
          <ProjectFormDialog clients={clients} project={project} tasks={tasks} />
        </div>
      </div>

      <section className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Project budget</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {project.budget_type === "none" ? (
              <p className="text-sm text-muted-foreground">No budget configured.</p>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-semibold">{usage.formattedUsed}</p>
                    <p className="text-sm text-muted-foreground">
                      of {project.budget_amount} {project.budget_type}
                      {project.budget_resets_monthly ? " this month" : ""}
                    </p>
                  </div>
                  <Badge variant={usageVariant}>{usage.pct}% used</Badge>
                </div>
                <Progress value={Math.min(100, usage.pct)} />
                {usage.pct >= project.budget_alert_pct ? (
                  <p className="text-sm text-amber-700">
                    Usage has reached the {project.budget_alert_pct}% alert threshold.
                  </p>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Billing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Type</span>
              <span>{project.billing_type.replace("_", " ")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Default rate</span>
              <span>{project.default_hourly_rate ?? "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Fixed fee</span>
              <span>{project.fixed_fee_amount ?? "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <Badge variant={project.archived ? "secondary" : "default"}>
                {project.archived ? "Archived" : "Active"}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Assigned tasks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ProjectTaskAssignmentForm projectId={project.id} tasks={tasks} />
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Task</TableHead>
                <TableHead>Rate override</TableHead>
                <TableHead>Billable override</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projectTasks.map((link) => (
                <TableRow key={link.id}>
                  <TableCell className="font-medium">
                    {link.tasks?.name ?? "Task"}
                  </TableCell>
                  <TableCell>
                    <form action={upsertProjectTaskAction} className="flex gap-2">
                      <input name="project_id" type="hidden" value={project.id} />
                      <input name="task_id" type="hidden" value={link.task_id} />
                      <Input
                        className="w-28"
                        defaultValue={link.hourly_rate ?? ""}
                        min="0"
                        name="hourly_rate"
                        step="0.01"
                        type="number"
                      />
                      <Select
                        defaultValue={
                          link.is_billable === null
                            ? "inherit"
                            : link.is_billable
                              ? "billable"
                              : "non_billable"
                        }
                        name="billable_override"
                      >
                        <SelectTrigger className="w-40">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent align="start">
                          <SelectItem value="inherit">Use defaults</SelectItem>
                          <SelectItem value="billable">Billable</SelectItem>
                          <SelectItem value="non_billable">Non-billable</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button size="sm" type="submit" variant="outline">
                        Save
                      </Button>
                    </form>
                  </TableCell>
                  <TableCell>
                    {link.is_billable === null
                      ? "Uses task default"
                      : link.is_billable
                        ? "Billable"
                        : "Non-billable"}
                  </TableCell>
                  <TableCell className="text-right">
                    <form action={removeProjectTaskAction}>
                      <input name="project_id" type="hidden" value={project.id} />
                      <input name="task_id" type="hidden" value={link.task_id} />
                      <Button size="icon-sm" type="submit" variant="ghost">
                        <Trash2 className="size-4" />
                        <span className="sr-only">Remove task</span>
                      </Button>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent entries</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Task</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead className="text-right">Edit</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.slice(0, 10).map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>{entry.spent_date}</TableCell>
                  <TableCell>{entry.tasks?.name ?? "Task"}</TableCell>
                  <TableCell>{formatDuration(entry.seconds)}</TableCell>
                  <TableCell>
                    {formatCurrency(
                      Math.round((entry.seconds / 3600) * Number(entry.hourly_rate_snapshot) * 100),
                      profile.currency
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <ManualEntryDialog
                      entry={entry}
                      projects={projectOptions}
                      tasks={taskOptions}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
