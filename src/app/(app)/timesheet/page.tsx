import Link from "next/link"
import { addDays, format } from "date-fns"

import { ManualEntryDialog } from "@/components/forms/manual-entry-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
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
  entryRoundedSeconds,
  projectLabel,
  summarizeEntries,
  type ProjectRow,
  type ProjectTaskRow,
  type TaskRow,
  type TimeEntryRow,
} from "@/lib/workspace"
import {
  formatDuration,
  getWeekDays,
  parseDateParam,
  startOfConfiguredWeek,
} from "@/lib/time"
import type { Tables } from "@/types/database.types"

export default async function TimesheetPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const params = await searchParams
  const { profile, supabase, user } = await requireUser()
  const anchor = parseDateParam(params.week)
  const weekStart = startOfConfiguredWeek(anchor, profile.week_start_day)
  const days = getWeekDays(anchor, profile.week_start_day)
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
    supabase.from("tasks").select("*").eq("user_id", user.id).order("name"),
    supabase.from("project_tasks").select("*, tasks(*)"),
    supabase
      .from("time_entries")
      .select("*, projects(*, clients(id,name)), tasks(*)")
      .eq("user_id", user.id)
      .gte("spent_date", format(weekStart, "yyyy-MM-dd"))
      .lte("spent_date", format(weekEnd, "yyyy-MM-dd"))
      .order("spent_date"),
  ])

  const projects = (projectsData ?? []) as ProjectRow[]
  const tasks = (tasksData ?? []) as TaskRow[]
  const projectTasks = (projectTasksData ?? []) as ProjectTaskRow[]
  const entries = (entriesData ?? []) as TimeEntryRow[]
  const pickerLinks = projectTasks as Tables<"project_tasks">[]
  const { projectOptions, taskOptions } = buildPickerOptions(
    projects,
    tasks,
    pickerLinks
  )
  const projectById = new Map(projects.map((project) => [project.id, project]))
  const taskById = new Map(tasks.map((task) => [task.id, task]))
  const rowKeys = new Set<string>()

  projectTasks.forEach((link) => rowKeys.add(`${link.project_id}:${link.task_id}`))
  entries.forEach((entry) => rowKeys.add(`${entry.project_id}:${entry.task_id}`))

  const rows = Array.from(rowKeys)
    .map((key) => {
      const [projectId, taskId] = key.split(":")
      const project = projectById.get(projectId)
      const task = taskById.get(taskId)

      if (!project || !task) {
        return null
      }

      return { key, project, task }
    })
    .filter(
      (row): row is { key: string; project: ProjectRow; task: TaskRow } =>
        Boolean(row)
    )
    .sort((a, b) =>
      `${projectLabel(a.project)} ${a.task.name}`.localeCompare(
        `${projectLabel(b.project)} ${b.task.name}`
      )
    )

  const summary = summarizeEntries(entries, profile)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Timesheet</h1>
          <p className="text-sm text-muted-foreground">
            Week of {format(weekStart, "MMM d, yyyy")} -{" "}
            {format(weekEnd, "MMM d, yyyy")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            render={
              <Link
                href={`/timesheet?week=${format(addDays(weekStart, -7), "yyyy-MM-dd")}`}
              />
            }
            variant="outline"
          >
            Previous
          </Button>
          <Button render={<Link href="/timesheet" />} variant="outline">
            This week
          </Button>
          <Button
            render={
              <Link
                href={`/timesheet?week=${format(addDays(weekStart, 7), "yyyy-MM-dd")}`}
              />
            }
            variant="outline"
          >
            Next
          </Button>
          <ManualEntryDialog
            defaultDate={format(weekStart, "yyyy-MM-dd")}
            projects={projectOptions}
            tasks={taskOptions}
            triggerLabel="Add row"
          />
        </div>
      </div>

      <Card>
        <CardContent className="overflow-x-auto pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-72">Project / Task</TableHead>
                {days.map((day) => (
                  <TableHead className="min-w-28 text-right" key={day.toISOString()}>
                    <span className="block">{format(day, "EEE")}</span>
                    <span className="text-xs text-muted-foreground">
                      {format(day, "MMM d")}
                    </span>
                  </TableHead>
                ))}
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const rowEntries = entries.filter(
                  (entry) =>
                    entry.project_id === row.project.id && entry.task_id === row.task.id
                )
                const rowTotal = rowEntries.reduce(
                  (sum, entry) => sum + entryRoundedSeconds(entry, profile),
                  0
                )

                return (
                  <TableRow key={row.key}>
                    <TableCell>
                      <div className="font-medium">{projectLabel(row.project)}</div>
                      <div className="text-sm text-muted-foreground">{row.task.name}</div>
                    </TableCell>
                    {days.map((day) => {
                      const dayKey = format(day, "yyyy-MM-dd")
                      const cellEntries = rowEntries.filter(
                        (entry) => entry.spent_date === dayKey
                      )
                      const total = cellEntries.reduce(
                        (sum, entry) => sum + entryRoundedSeconds(entry, profile),
                        0
                      )

                      return (
                        <TableCell className="text-right" key={dayKey}>
                          <Sheet>
                            <SheetTrigger render={<Button size="sm" variant="ghost" />}>
                              {total ? formatDuration(total) : "-"}
                            </SheetTrigger>
                            <SheetContent className="sm:max-w-xl">
                              <SheetHeader>
                                <SheetTitle>
                                  {row.task.name} on {format(day, "MMM d")}
                                </SheetTitle>
                                <SheetDescription>
                                  {projectLabel(row.project)}
                                </SheetDescription>
                              </SheetHeader>
                              <div className="space-y-3 p-4">
                                <ManualEntryDialog
                                  defaultDate={dayKey}
                                  projects={projectOptions}
                                  tasks={taskOptions}
                                  triggerLabel="Add entry"
                                />
                                {cellEntries.map((entry) => (
                                  <div
                                    className="flex items-center justify-between rounded-lg border p-3"
                                    key={entry.id}
                                  >
                                    <div>
                                      <p className="font-medium">
                                        {formatDuration(
                                          entryRoundedSeconds(entry, profile)
                                        )}
                                      </p>
                                      <p className="text-sm text-muted-foreground">
                                        {entry.notes || "No notes"}
                                      </p>
                                    </div>
                                    <ManualEntryDialog
                                      entry={entry}
                                      projects={projectOptions}
                                      tasks={taskOptions}
                                    />
                                  </div>
                                ))}
                                {!cellEntries.length ? (
                                  <p className="text-sm text-muted-foreground">
                                    No entries for this cell yet.
                                  </p>
                                ) : null}
                              </div>
                            </SheetContent>
                          </Sheet>
                        </TableCell>
                      )
                    })}
                    <TableCell className="text-right font-medium">
                      {formatDuration(rowTotal)}
                    </TableCell>
                  </TableRow>
                )
              })}
              {!rows.length ? (
                <TableRow>
                  <TableCell className="text-muted-foreground" colSpan={9}>
                    Add a project/task row to begin the week.
                  </TableCell>
                </TableRow>
              ) : null}
              <TableRow className="bg-muted/40 font-medium">
                <TableCell>Daily totals</TableCell>
                {days.map((day) => {
                  const dayKey = format(day, "yyyy-MM-dd")
                  const total = entries
                    .filter((entry) => entry.spent_date === dayKey)
                    .reduce(
                      (sum, entry) => sum + entryRoundedSeconds(entry, profile),
                      0
                    )

                  return (
                    <TableCell className="text-right" key={dayKey}>
                      {formatDuration(total)}
                    </TableCell>
                  )
                })}
                <TableCell className="text-right">
                  {formatDuration(summary.roundedSeconds)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Weekly total</p>
            <p className="text-2xl font-semibold">
              {formatDuration(summary.roundedSeconds)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Billable</p>
            <p className="text-2xl font-semibold">
              {formatDuration(summary.billableSeconds)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Non-billable</p>
            <p className="text-2xl font-semibold">
              {formatDuration(summary.nonBillableSeconds)}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
