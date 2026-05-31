import { format, parseISO } from "date-fns"
import { notFound } from "next/navigation"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  buildReportRows,
  filterEntries,
  filterExpenses,
  parseReportFiltersFromRecord,
  parseSharedReportOptions,
  reportTotals,
} from "@/lib/reports"
import { createServiceRoleClient } from "@/lib/supabase/admin"
import { formatCurrency, secondsToHours } from "@/lib/time"
import { entryElapsedSeconds, entryRoundedSeconds } from "@/lib/workspace"
import type { ExpenseRow, TimeEntryRow } from "@/lib/workspace"

export const dynamic = "force-dynamic"

export default async function SharedReportPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const supabase = createServiceRoleClient()
  const { data: share } = await supabase
    .from("report_shares")
    .select("*")
    .eq("token", token)
    .is("revoked_at", null)
    .maybeSingle()

  if (!share) {
    notFound()
  }

  const filters = parseReportFiltersFromRecord(share.filters)
  const options = parseSharedReportOptions(share.options)
  const [{ data: profile }, { data: entriesData }, { data: expensesData }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", share.user_id).single(),
      supabase
        .from("time_entries")
        .select("*, projects(*, clients(id,name)), tasks(*)")
        .eq("user_id", share.user_id)
        .gte("spent_date", filters.from)
        .lte("spent_date", filters.to)
        .order("spent_date"),
      options.include_expenses
        ? supabase
            .from("expenses")
            .select("*, projects(*, clients(id,name))")
            .eq("user_id", share.user_id)
            .gte("spent_date", filters.from)
            .lte("spent_date", filters.to)
            .order("spent_date")
        : Promise.resolve({ data: [] }),
    ])

  const settings = profile ?? {
    currency: "AUD",
    rounding_increment_minutes: 0,
    rounding_mode: "nearest" as const,
  }
  const entries = filterEntries((entriesData ?? []) as TimeEntryRow[], filters)
  const expenses = options.include_expenses
    ? filterExpenses((expensesData ?? []) as ExpenseRow[], filters)
    : []
  const rows = buildReportRows(entries, settings, filters.group_by)
  const totals = reportTotals(entries, settings, expenses)
  const totalSeconds =
    options.hours_mode === "raw" ? totals.rawSeconds : totals.roundedSeconds
  const billableSeconds = entries
    .filter((entry) => entry.is_billable)
    .reduce(
      (sum, entry) =>
        sum +
        (options.hours_mode === "raw"
          ? entryElapsedSeconds(entry)
          : entryRoundedSeconds(entry, settings)),
      0
    )

  return (
    <main className="min-h-screen bg-muted/30 px-4 py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="space-y-3">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Tempo report</p>
              <h1 className="text-3xl font-semibold tracking-tight">{share.name}</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {format(parseISO(filters.from), "MMM d, yyyy")} to{" "}
                {format(parseISO(filters.to), "MMM d, yyyy")}
              </p>
            </div>
            <Badge variant="secondary">Grouped by {filters.group_by}</Badge>
          </div>
        </header>

        <section
          className={
            options.include_amounts || options.include_expenses
              ? "grid gap-4 md:grid-cols-3"
              : "grid gap-4 md:grid-cols-2"
          }
        >
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Hours</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">
              {secondsToHours(totalSeconds).toFixed(2)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                Billable hours
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">
              {secondsToHours(billableSeconds).toFixed(2)}
            </CardContent>
          </Card>
          {options.include_amounts ? (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm text-muted-foreground">
                  Amount
                </CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-semibold">
                {formatCurrency(totals.amountCents, settings.currency)}
              </CardContent>
            </Card>
          ) : null}
        </section>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Hours by {filters.group_by}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Group</TableHead>
                  <TableHead className="text-right">Hours</TableHead>
                  {options.include_amounts ? (
                    <TableHead className="text-right">Amount</TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const seconds =
                    options.hours_mode === "raw" ? row.rawSeconds : row.roundedSeconds

                  return (
                    <TableRow key={row.key}>
                      <TableCell className="font-medium">{row.label}</TableCell>
                      <TableCell className="text-right">
                        {secondsToHours(seconds).toFixed(2)}
                      </TableCell>
                      {options.include_amounts ? (
                        <TableCell className="text-right">
                          {formatCurrency(row.amountCents, settings.currency)}
                        </TableCell>
                      ) : null}
                    </TableRow>
                  )
                })}
                {!rows.length ? (
                  <TableRow>
                    <TableCell
                      className="text-muted-foreground"
                      colSpan={options.include_amounts ? 3 : 2}
                    >
                      No time entries match this report.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {options.include_expenses && expenses.length ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Expenses</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expenses.map((expense) => (
                    <TableRow key={expense.id}>
                      <TableCell>{expense.spent_date}</TableCell>
                      <TableCell>{expense.projects?.name ?? "-"}</TableCell>
                      <TableCell>{expense.category}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(
                          Math.round(Number(expense.amount) * 100),
                          settings.currency
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </main>
  )
}
