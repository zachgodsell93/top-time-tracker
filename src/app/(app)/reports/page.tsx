import Link from "next/link"
import { headers } from "next/headers"
import { Download, Link2 } from "lucide-react"

import { createReportShareAction } from "@/app/actions/reports"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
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
  buildReportRows,
  filterEntries,
  filterExpenses,
  parseSharedReportOptions,
  parseReportFilters,
  reportTotals,
} from "@/lib/reports"
import { formatCurrency, secondsToHours } from "@/lib/time"
import {
  projectLabel,
  type ClientRow,
  type ExpenseRow,
  type ProjectRow,
  type TaskRow,
  type TimeEntryRow,
} from "@/lib/workspace"
import type { Tables } from "@/types/database.types"

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const params = await searchParams
  const requestHeaders = await headers()
  const urlParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value) urlParams.set(key, value)
  })
  const filters = parseReportFilters(urlParams)
  const shareToken = params.share
  const { profile, supabase, user } = await requireUser()
  const [
    { data: clientsData },
    { data: projectsData },
    { data: tasksData },
    { data: entriesData },
    { data: expensesData },
    { data: sharesData },
  ] = await Promise.all([
    supabase.from("clients").select("*").eq("user_id", user.id).order("name"),
    supabase
      .from("projects")
      .select("*, clients(id,name)")
      .eq("user_id", user.id)
      .order("name"),
    supabase.from("tasks").select("*").eq("user_id", user.id).order("name"),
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
    supabase
      .from("report_shares")
      .select("*")
      .eq("user_id", user.id)
      .is("revoked_at", null)
      .order("created_at", { ascending: false })
      .limit(8),
  ])

  const clients = (clientsData ?? []) as ClientRow[]
  const projects = (projectsData ?? []) as ProjectRow[]
  const tasks = (tasksData ?? []) as TaskRow[]
  const shares = (sharesData ?? []) as Tables<"report_shares">[]
  const filteredEntries = filterEntries((entriesData ?? []) as TimeEntryRow[], filters)
  const filteredExpenses = filterExpenses(
    (expensesData ?? []) as ExpenseRow[],
    filters
  )
  const rows = buildReportRows(filteredEntries, profile, filters.group_by)
  const totals = reportTotals(filteredEntries, profile, filteredExpenses)
  const query = new URLSearchParams(filters).toString()
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? ""
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https")
  const origin = host ? `${protocol}://${host}` : ""
  const createdShare = shareToken
    ? shares.find((share) => share.token === shareToken)
    : null
  const shareUrl = createdShare
    ? `${origin}/share/reports/${createdShare.token}`
    : null

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
          <p className="text-sm text-muted-foreground">
            Filter, group, and export rounded hours with raw-hour audit columns.
          </p>
        </div>
        <div className="flex gap-2">
          <Button render={<a href={`/reports/export.csv?${query}`} />} variant="outline">
            <Download className="size-4" />
            CSV
          </Button>
          <Button render={<a href={`/reports/export.pdf?${query}`} />} variant="outline">
            <Download className="size-4" />
            PDF
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form className="grid gap-3 md:grid-cols-3 lg:grid-cols-6">
            <Field>
              <FieldLabel>From</FieldLabel>
              <Input defaultValue={filters.from} name="from" type="date" />
            </Field>
            <Field>
              <FieldLabel>To</FieldLabel>
              <Input defaultValue={filters.to} name="to" type="date" />
            </Field>
            <Field>
              <FieldLabel>Client</FieldLabel>
              <Select defaultValue={filters.client_id} name="client_id">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start">
                  <SelectItem value="all">All clients</SelectItem>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>Project</FieldLabel>
              <Select defaultValue={filters.project_id} name="project_id">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start">
                  <SelectItem value="all">All projects</SelectItem>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {projectLabel(project)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>Task</FieldLabel>
              <Select defaultValue={filters.task_id} name="task_id">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start">
                  <SelectItem value="all">All tasks</SelectItem>
                  {tasks.map((task) => (
                    <SelectItem key={task.id} value={task.id}>
                      {task.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>Group</FieldLabel>
              <Select defaultValue={filters.group_by} name="group_by">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start">
                  <SelectItem value="client">Client</SelectItem>
                  <SelectItem value="project">Project</SelectItem>
                  <SelectItem value="task">Task</SelectItem>
                  <SelectItem value="day">Day</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>Billable</FieldLabel>
              <Select defaultValue={filters.billable} name="billable">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start">
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="billable">Billable</SelectItem>
                  <SelectItem value="non_billable">Non-billable</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel>Share name</FieldLabel>
              <Input defaultValue="Client report" name="share_name" />
            </Field>
            <Field>
              <FieldLabel>Shared hours</FieldLabel>
              <Select defaultValue="rounded" name="hours_mode">
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start">
                  <SelectItem value="rounded">Rounded total</SelectItem>
                  <SelectItem value="raw">Raw total</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field className="justify-end pb-1" orientation="horizontal">
              <Checkbox defaultChecked name="include_amounts" />
              <FieldLabel>Amounts</FieldLabel>
            </Field>
            <Field className="justify-end pb-1" orientation="horizontal">
              <Checkbox defaultChecked name="include_expenses" />
              <FieldLabel>Expenses</FieldLabel>
            </Field>
            <div className="flex items-end">
              <Button type="submit">Apply</Button>
            </div>
            <div className="flex items-end">
              <Button formAction={createReportShareAction} type="submit" variant="secondary">
                <Link2 className="size-4" />
                Create link
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {createdShare && shareUrl ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Report link created</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <a className="break-all text-sm text-primary underline" href={shareUrl}>
              {shareUrl}
            </a>
            <Button render={<Link href={`/share/reports/${createdShare.token}`} />} variant="outline">
              Open
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {shares.length ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Shared report links</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {shares.map((share) => {
                const options = parseSharedReportOptions(share.options)
                const url = `${origin}/share/reports/${share.token}`

                return (
                  <div
                    className="flex flex-col justify-between gap-2 rounded-lg border p-3 sm:flex-row sm:items-center"
                    key={share.id}
                  >
                    <div>
                      <p className="font-medium">{share.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {options.hours_mode === "rounded" ? "Rounded hours" : "Raw hours"}
                        {options.include_amounts ? " · amounts" : ""}
                        {options.include_expenses ? " · expenses" : ""}
                      </p>
                    </div>
                    <a className="break-all text-sm text-primary underline" href={url}>
                      {url}
                    </a>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total hours</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {secondsToHours(totals.roundedSeconds).toFixed(2)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Billable hours
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {secondsToHours(totals.billableSeconds).toFixed(2)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Billable amount
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {formatCurrency(totals.amountCents, profile.currency)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              Non-billable hours
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">
            {secondsToHours(totals.nonBillableSeconds).toFixed(2)}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-base">
            Grouped hours
            <Badge variant="secondary">{filters.group_by}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Group</TableHead>
                <TableHead className="text-right">Raw hours</TableHead>
                <TableHead className="text-right">Rounded hours</TableHead>
                <TableHead className="text-right">Billable amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.key}>
                  <TableCell className="font-medium">{row.label}</TableCell>
                  <TableCell className="text-right">
                    {secondsToHours(row.rawSeconds).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    {secondsToHours(row.roundedSeconds).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(row.amountCents, profile.currency)}
                  </TableCell>
                </TableRow>
              ))}
              {!rows.length ? (
                <TableRow>
                  <TableCell className="text-muted-foreground" colSpan={4}>
                    No time entries match these filters.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {filteredExpenses.length ? (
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
                {filteredExpenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>{expense.spent_date}</TableCell>
                    <TableCell>{expense.projects?.name ?? "-"}</TableCell>
                    <TableCell>{expense.category}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(Math.round(Number(expense.amount) * 100), profile.currency)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
