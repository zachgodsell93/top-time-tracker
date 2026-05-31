import { addDays, format } from "date-fns"
import { AlertTriangle, Clock3, TimerReset } from "lucide-react"

import { ManualEntryDialog } from "@/components/forms/manual-entry-dialog"
import { TimerPanel } from "@/components/timer/timer-panel"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import {
  buildPickerOptions,
  budgetUsageForProject,
  entryElapsedSeconds,
  projectLabel,
  summarizeEntries,
  type ProjectRow,
  type TimeEntryRow,
} from "@/lib/workspace"
import { requireUser } from "@/lib/auth"
import {
  formatCurrency,
  formatDuration,
  formatHours,
  startOfConfiguredWeek,
  todayDate,
} from "@/lib/time"
import type { Tables } from "@/types/database.types"

export default async function DashboardPage() {
  const { profile, supabase, user } = await requireUser()
  const today = todayDate()
  const weekStart = startOfConfiguredWeek(new Date(), profile.week_start_day)
  const weekEnd = addDays(weekStart, 6)

  const [
    { data: projectsData },
    { data: tasksData },
    { data: projectTasksData },
    { data: entriesData },
  ] = await Promise.all([
    supabase
      .from("projects")
      .select("*, clients(id,name)")
      .eq("user_id", user.id)
      .order("name"),
    supabase
      .from("tasks")
      .select("*")
      .eq("user_id", user.id)
      .order("name"),
    supabase.from("project_tasks").select("*"),
    supabase
      .from("time_entries")
      .select("*, projects(*, clients(id,name)), tasks(*)")
      .eq("user_id", user.id)
      .gte("spent_date", format(weekStart, "yyyy-MM-dd"))
      .lte("spent_date", format(weekEnd, "yyyy-MM-dd"))
      .order("created_at", { ascending: false }),
  ])

  const projects = (projectsData ?? []) as ProjectRow[]
  const tasks = (tasksData ?? []) as Tables<"tasks">[]
  const projectTasks = (projectTasksData ?? []) as Tables<"project_tasks">[]
  const entries = (entriesData ?? []) as TimeEntryRow[]
  const { projectOptions, taskOptions } = buildPickerOptions(
    projects,
    tasks,
    projectTasks
  )
  const running = entries.find((entry) => entry.is_running)
  const todayEntries = entries.filter((entry) => entry.spent_date === today)
  const todaySummary = summarizeEntries(todayEntries, profile)
  const weekSummary = summarizeEntries(entries, profile)
  const runningView = running
    ? {
        id: running.id,
        notes: running.notes,
        projectLabel: running.projects ? projectLabel(running.projects) : "Project",
        seconds: running.seconds,
        startedAt: running.started_at ?? new Date().toISOString(),
        taskLabel: running.tasks?.name ?? "Task",
      }
    : null
  const budgetEntriesByProject = new Map<string, Tables<"time_entries">[]>()
  entries.forEach((entry) => {
    budgetEntriesByProject.set(entry.project_id, [
      ...(budgetEntriesByProject.get(entry.project_id) ?? []),
      entry,
    ])
  })
  const budgetWarnings = projects
    .filter((project) => project.budget_type !== "none")
    .map((project) => ({
      project,
      usage: budgetUsageForProject(
        project,
        budgetEntriesByProject.get(project.id) ?? [],
        profile
      ),
    }))
    .filter(({ project, usage }) => usage.pct >= project.budget_alert_pct)
    .sort((a, b) => b.usage.pct - a.usage.pct)
    .slice(0, 5)
  const longRunning =
    running && entryElapsedSeconds(running) >= 4 * 60 * 60 ? running : null

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Today, this week, running timers, and budget pressure.
          </p>
        </div>
        <ManualEntryDialog projects={projectOptions} tasks={taskOptions} />
      </div>

      {longRunning ? (
        <Alert>
          <AlertTriangle className="size-4" />
          <AlertTitle>Timer reminder</AlertTitle>
          <AlertDescription>
            Your active timer has been running for{" "}
            {formatDuration(entryElapsedSeconds(longRunning))}.
          </AlertDescription>
        </Alert>
      ) : null}
      {!todayEntries.length && !running ? (
        <Alert>
          <Clock3 className="size-4" />
          <AlertTitle>No time logged today</AlertTitle>
          <AlertDescription>
            Start a timer or add a manual entry before the day gets away.
          </AlertDescription>
        </Alert>
      ) : null}

      <TimerPanel
        projects={projectOptions}
        running={runningView}
        tasks={taskOptions}
      />

      <section className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Today
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {formatHours(todaySummary.roundedSeconds, profile)}h
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              This week
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {formatHours(weekSummary.roundedSeconds, profile)}h
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Billable split
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="text-2xl font-semibold">
              {formatHours(weekSummary.billableSeconds, profile)}h
            </p>
            <p className="text-sm text-muted-foreground">
              {formatHours(weekSummary.nonBillableSeconds, profile)}h non-billable
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Billable amount
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {formatCurrency(weekSummary.amountCents, profile.currency)}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TimerReset className="size-4" />
              Recent timers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {entries.slice(0, 6).map((entry) => (
              <div
                className="flex items-center justify-between rounded-lg border p-3"
                key={entry.id}
              >
                <div>
                  <p className="font-medium">
                    {entry.projects ? projectLabel(entry.projects) : "Project"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {entry.tasks?.name ?? "Task"} - {entry.spent_date}
                  </p>
                </div>
                <div className="text-right">
                  <Badge variant={entry.is_running ? "default" : "secondary"}>
                    {entry.is_running ? "Running" : "Logged"}
                  </Badge>
                  <p className="mt-1 font-mono text-sm">
                    {formatDuration(entryElapsedSeconds(entry))}
                  </p>
                </div>
              </div>
            ))}
            {!entries.length ? (
              <p className="text-sm text-muted-foreground">No entries yet.</p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Projects nearing budget</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {budgetWarnings.map(({ project, usage }) => (
              <div className="space-y-2" key={project.id}>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium">{project.name}</p>
                  <Badge variant={usage.pct >= 100 ? "destructive" : "secondary"}>
                    {usage.pct}%
                  </Badge>
                </div>
                <Progress value={Math.min(100, usage.pct)} />
                <p className="text-sm text-muted-foreground">
                  {usage.formattedUsed} of {project.budget_amount}{" "}
                  {project.budget_type}
                </p>
              </div>
            ))}
            {!budgetWarnings.length ? (
              <p className="text-sm text-muted-foreground">
                No projects have crossed their budget alert threshold.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
