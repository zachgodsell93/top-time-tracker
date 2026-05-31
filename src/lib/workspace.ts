import { endOfMonth, format, parseISO, startOfMonth } from "date-fns"

import {
  formatCurrency,
  rateToAmountCents,
  roundSeconds,
  type RoundingSettings,
} from "@/lib/time"
import type { Tables } from "@/types/database.types"

export type ClientRow = Tables<"clients">
export type TaskRow = Tables<"tasks">
export type ProjectRow = Tables<"projects"> & {
  clients?: Pick<Tables<"clients">, "id" | "name"> | null
}
export type ProjectTaskRow = Tables<"project_tasks"> & {
  tasks?: TaskRow | null
}
export type TimeEntryRow = Tables<"time_entries"> & {
  projects?: (ProjectRow & { clients?: Pick<Tables<"clients">, "id" | "name"> | null }) | null
  tasks?: TaskRow | null
}
export type ExpenseRow = Tables<"expenses"> & {
  projects?: ProjectRow | null
}

export function projectLabel(project: ProjectRow) {
  const clientName = project.clients?.name
  const code = project.code ? `[${project.code}] ` : ""
  return `${clientName ? `${clientName} -> ` : ""}${code}${project.name}`
}

export function buildPickerOptions(
  projects: ProjectRow[],
  tasks: TaskRow[],
  projectTasks: Tables<"project_tasks">[]
) {
  const activeProjects = projects.filter((project) => !project.archived)
  const projectById = new Map(projects.map((project) => [project.id, project]))
  const taskById = new Map(tasks.map((task) => [task.id, task]))
  const projectOptions = activeProjects.map((project) => ({
    color: project.color,
    id: project.id,
    label: projectLabel(project),
  }))
  const taskOptions = projectTasks
    .map((link) => {
      const task = taskById.get(link.task_id)
      if (!task || task.archived) {
        return null
      }
      const project = projectById.get(link.project_id)
      const isBillableDefault =
        project?.billing_type !== "non_billable" &&
        (link.is_billable ??
          task.is_billable_default ??
          project?.is_billable_default ??
          true)

      return {
        id: task.id,
        isBillableDefault,
        label: task.name,
        projectId: link.project_id,
      }
    })
    .filter(
      (
        task
      ): task is {
        id: string
        isBillableDefault: boolean
        label: string
        projectId: string
      } => Boolean(task)
    )

  return { projectOptions, taskOptions }
}

export function entryElapsedSeconds(entry: Tables<"time_entries">, now = new Date()) {
  if (!entry.is_running || !entry.started_at) {
    return entry.seconds
  }

  return (
    entry.seconds +
    Math.max(0, Math.round((now.getTime() - new Date(entry.started_at).getTime()) / 1000))
  )
}

export function entryRoundedSeconds(
  entry: Tables<"time_entries">,
  settings: RoundingSettings
) {
  return roundSeconds(entryElapsedSeconds(entry), settings)
}

export function entryAmountCents(
  entry: Tables<"time_entries">,
  settings: RoundingSettings
) {
  if (!entry.is_billable) {
    return 0
  }

  return rateToAmountCents(entryRoundedSeconds(entry, settings), Number(entry.hourly_rate_snapshot))
}

export function summarizeEntries(
  entries: Tables<"time_entries">[],
  settings: RoundingSettings
) {
  return entries.reduce(
    (summary, entry) => {
      const rawSeconds = entryElapsedSeconds(entry)
      const roundedSeconds = roundSeconds(rawSeconds, settings)
      const amountCents = entryAmountCents(entry, settings)

      summary.rawSeconds += rawSeconds
      summary.roundedSeconds += roundedSeconds
      summary.amountCents += amountCents
      if (entry.is_billable) {
        summary.billableSeconds += roundedSeconds
      } else {
        summary.nonBillableSeconds += roundedSeconds
      }

      return summary
    },
    {
      amountCents: 0,
      billableSeconds: 0,
      nonBillableSeconds: 0,
      rawSeconds: 0,
      roundedSeconds: 0,
    }
  )
}

export function budgetUsageForProject(
  project: Tables<"projects">,
  entries: Tables<"time_entries">[],
  settings: RoundingSettings
) {
  const now = new Date()
  const scopedEntries = project.budget_resets_monthly
    ? entries.filter((entry) => {
        const spentDate = parseISO(entry.spent_date)
        return spentDate >= startOfMonth(now) && spentDate <= endOfMonth(now)
      })
    : entries
  const summary = summarizeEntries(scopedEntries, settings)
  const used =
    project.budget_type === "fees"
      ? summary.amountCents / 100
      : project.budget_type === "hours"
        ? summary.roundedSeconds / 3600
        : 0
  const budget = Number(project.budget_amount ?? 0)
  const pct = budget > 0 ? Math.round((used / budget) * 100) : 0

  return {
    budget,
    formattedUsed:
      project.budget_type === "fees"
        ? formatCurrency(Math.round(used * 100))
        : `${used.toFixed(2)}h`,
    pct,
    used,
  }
}

export function reportFileStamp() {
  return format(new Date(), "yyyyMMdd-HHmm")
}
