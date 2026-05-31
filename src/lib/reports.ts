import { format, parseISO } from "date-fns"

import {
  entryAmountCents,
  entryElapsedSeconds,
  projectLabel,
  summarizeEntries,
  type ExpenseRow,
  type TimeEntryRow,
} from "@/lib/workspace"
import { roundSeconds, secondsToHours, type RoundingSettings } from "@/lib/time"
import type { Tables } from "@/types/database.types"

export type ReportGroupBy = "client" | "project" | "task" | "day"
export type SharedReportHoursMode = "rounded" | "raw"

export type ReportFilters = {
  billable: "all" | "billable" | "non_billable"
  client_id: string
  from: string
  group_by: ReportGroupBy
  project_id: string
  task_id: string
  to: string
}

export type SharedReportOptions = {
  hours_mode: SharedReportHoursMode
  include_amounts: boolean
  include_expenses: boolean
}

export type ReportRow = {
  amountCents: number
  billableSeconds: number
  key: string
  label: string
  nonBillableSeconds: number
  rawSeconds: number
  roundedSeconds: number
}

export const reportFilterKeys = [
  "billable",
  "client_id",
  "from",
  "group_by",
  "project_id",
  "task_id",
  "to",
] as const

export function parseReportFilters(searchParams: URLSearchParams): ReportFilters {
  const today = format(new Date(), "yyyy-MM-dd")
  const firstOfMonth = format(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    "yyyy-MM-dd"
  )
  const group = searchParams.get("group_by")
  const billable = searchParams.get("billable")

  return {
    billable:
      billable === "billable" || billable === "non_billable" ? billable : "all",
    client_id: searchParams.get("client_id") ?? "all",
    from: searchParams.get("from") ?? firstOfMonth,
    group_by:
      group === "client" || group === "project" || group === "task" || group === "day"
        ? group
        : "project",
    project_id: searchParams.get("project_id") ?? "all",
    task_id: searchParams.get("task_id") ?? "all",
    to: searchParams.get("to") ?? today,
  }
}

export function reportFiltersToSearchParams(filters: ReportFilters) {
  const params = new URLSearchParams()

  reportFilterKeys.forEach((key) => {
    params.set(key, filters[key])
  })

  return params
}

export function reportFiltersToRecord(filters: ReportFilters) {
  return reportFilterKeys.reduce(
    (record, key) => ({
      ...record,
      [key]: filters[key],
    }),
    {} as Record<(typeof reportFilterKeys)[number], string>
  )
}

export function parseReportFiltersFromRecord(value: unknown) {
  const params = new URLSearchParams()

  if (value && typeof value === "object" && !Array.isArray(value)) {
    reportFilterKeys.forEach((key) => {
      const filterValue = (value as Record<string, unknown>)[key]
      if (typeof filterValue === "string") {
        params.set(key, filterValue)
      }
    })
  }

  return parseReportFilters(params)
}

export function parseSharedReportOptions(value: unknown): SharedReportOptions {
  const record =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {}
  const hoursMode = record.hours_mode

  return {
    hours_mode: hoursMode === "raw" ? "raw" : "rounded",
    include_amounts:
      typeof record.include_amounts === "boolean" ? record.include_amounts : true,
    include_expenses:
      typeof record.include_expenses === "boolean" ? record.include_expenses : true,
  }
}

export function filterEntries(entries: TimeEntryRow[], filters: ReportFilters) {
  return entries.filter((entry) => {
    const clientId = entry.projects?.client_id ?? "none"

    return (
      entry.spent_date >= filters.from &&
      entry.spent_date <= filters.to &&
      (filters.client_id === "all" || clientId === filters.client_id) &&
      (filters.project_id === "all" || entry.project_id === filters.project_id) &&
      (filters.task_id === "all" || entry.task_id === filters.task_id) &&
      (filters.billable === "all" ||
        (filters.billable === "billable" && entry.is_billable) ||
        (filters.billable === "non_billable" && !entry.is_billable))
    )
  })
}

export function filterExpenses(expenses: ExpenseRow[], filters: ReportFilters) {
  return expenses.filter((expense) => {
    const clientId = expense.projects?.client_id ?? "none"

    return (
      expense.spent_date >= filters.from &&
      expense.spent_date <= filters.to &&
      (filters.client_id === "all" || clientId === filters.client_id) &&
      (filters.project_id === "all" || expense.project_id === filters.project_id) &&
      (filters.billable === "all" ||
        (filters.billable === "billable" && expense.is_billable) ||
        (filters.billable === "non_billable" && !expense.is_billable))
    )
  })
}

function groupLabel(entry: TimeEntryRow, groupBy: ReportGroupBy) {
  if (groupBy === "client") {
    return entry.projects?.clients?.name ?? "No client"
  }

  if (groupBy === "task") {
    return entry.tasks?.name ?? "No task"
  }

  if (groupBy === "day") {
    return format(parseISO(entry.spent_date), "yyyy-MM-dd")
  }

  return entry.projects ? projectLabel(entry.projects) : "No project"
}

export function buildReportRows(
  entries: TimeEntryRow[],
  settings: RoundingSettings,
  groupBy: ReportGroupBy
) {
  const rows = new Map<string, ReportRow>()

  entries.forEach((entry) => {
    const label = groupLabel(entry, groupBy)
    const rawSeconds = entryElapsedSeconds(entry)
    const roundedSeconds = roundSeconds(rawSeconds, settings)
    const amountCents = entryAmountCents(entry, settings)
    const current =
      rows.get(label) ??
      ({
        amountCents: 0,
        billableSeconds: 0,
        key: label,
        label,
        nonBillableSeconds: 0,
        rawSeconds: 0,
        roundedSeconds: 0,
      } satisfies ReportRow)

    current.rawSeconds += rawSeconds
    current.roundedSeconds += roundedSeconds
    current.amountCents += amountCents
    if (entry.is_billable) {
      current.billableSeconds += roundedSeconds
    } else {
      current.nonBillableSeconds += roundedSeconds
    }
    rows.set(label, current)
  })

  return Array.from(rows.values()).sort((a, b) => a.label.localeCompare(b.label))
}

export function reportTotals(
  entries: Tables<"time_entries">[],
  settings: RoundingSettings,
  expenses: ExpenseRow[]
) {
  const entrySummary = summarizeEntries(entries, settings)
  const expenseCents = expenses.reduce(
    (sum, expense) => sum + Math.round(Number(expense.amount) * 100),
    0
  )

  return { ...entrySummary, expenseCents }
}

export function toCsv(rows: ReportRow[], expenses: ExpenseRow[], currency: string) {
  const header = [
    "group",
    "raw_hours",
    "rounded_hours",
    "billable_hours",
    "non_billable_hours",
    `amount_${currency.toLowerCase()}`,
  ]
  const escape = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`
  const lines = [
    header.map(escape).join(","),
    ...rows.map((row) =>
      [
        row.label,
        secondsToHours(row.rawSeconds).toFixed(4),
        secondsToHours(row.roundedSeconds).toFixed(4),
        secondsToHours(row.billableSeconds).toFixed(4),
        secondsToHours(row.nonBillableSeconds).toFixed(4),
        (row.amountCents / 100).toFixed(2),
      ]
        .map(escape)
        .join(",")
    ),
  ]

  if (expenses.length) {
    lines.push("")
    lines.push(["expense_date", "project", "category", "billable", "amount"].map(escape).join(","))
    expenses.forEach((expense) => {
      lines.push(
        [
          expense.spent_date,
          expense.projects?.name ?? "",
          expense.category,
          expense.is_billable ? "yes" : "no",
          Number(expense.amount).toFixed(2),
        ]
          .map(escape)
          .join(",")
      )
    })
  }

  return lines.join("\n")
}
