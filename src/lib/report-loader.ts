import "server-only"

import { requireUser } from "@/lib/auth"
import {
  buildReportRows,
  filterEntries,
  filterExpenses,
  parseReportFilters,
  reportTotals,
} from "@/lib/reports"
import type { ExpenseRow, TimeEntryRow } from "@/lib/workspace"

export async function loadReport(searchParams: URLSearchParams) {
  const filters = parseReportFilters(searchParams)
  const { profile, supabase, user } = await requireUser()
  const [{ data: entriesData }, { data: expensesData }] = await Promise.all([
    supabase
      .from("time_entries")
      .select("*, projects(*, clients(id,name)), tasks(*)")
      .eq("user_id", user.id)
      .gte("spent_date", filters.from)
      .lte("spent_date", filters.to)
      .order("spent_date"),
    supabase
      .from("expenses")
      .select("*, projects(*, clients(id,name))")
      .eq("user_id", user.id)
      .gte("spent_date", filters.from)
      .lte("spent_date", filters.to)
      .order("spent_date"),
  ])
  const entries = filterEntries((entriesData ?? []) as TimeEntryRow[], filters)
  const expenses = filterExpenses((expensesData ?? []) as ExpenseRow[], filters)
  const rows = buildReportRows(entries, profile, filters.group_by)
  const totals = reportTotals(entries, profile, expenses)

  return {
    entries,
    expenses,
    filters,
    profile,
    rows,
    totals,
  }
}
