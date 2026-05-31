import { Trash2 } from "lucide-react"

import { deleteExpenseAction } from "@/app/actions/workspace"
import { ExpenseFormDialog } from "@/components/forms/expense-form-dialog"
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
import { formatCurrency } from "@/lib/time"
import type { ExpenseRow, ProjectRow } from "@/lib/workspace"

export default async function ExpensesPage() {
  const { profile, supabase, user } = await requireUser()
  const [{ data: projectsData }, { data: expensesData }] = await Promise.all([
    supabase
      .from("projects")
      .select("*, clients(id,name)")
      .eq("user_id", user.id)
      .order("name"),
    supabase
      .from("expenses")
      .select("*, projects(*, clients(id,name))")
      .eq("user_id", user.id)
      .order("spent_date", { ascending: false }),
  ])
  const projects = (projectsData ?? []) as ProjectRow[]
  const expenses = (expensesData ?? []) as ExpenseRow[]
  const signedUrls = new Map<string, string>()

  await Promise.all(
    expenses.map(async (expense) => {
      if (!expense.receipt_path) return
      const { data } = await supabase.storage
        .from("receipts")
        .createSignedUrl(expense.receipt_path, 60 * 5)
      if (data?.signedUrl) {
        signedUrls.set(expense.id, data.signedUrl)
      }
    })
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Expenses</h1>
          <p className="text-sm text-muted-foreground">
            Log billable expenses and attach private receipts.
          </p>
        </div>
        <ExpenseFormDialog projects={projects.filter((project) => !project.archived)} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Expense log</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Receipt</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {expenses.map((expense) => (
                <TableRow key={expense.id}>
                  <TableCell>{expense.spent_date}</TableCell>
                  <TableCell>{expense.projects?.name ?? "-"}</TableCell>
                  <TableCell>{expense.category}</TableCell>
                  <TableCell>
                    {signedUrls.has(expense.id) ? (
                      <Button
                        render={<a href={signedUrls.get(expense.id)} target="_blank" />}
                        size="sm"
                        variant="outline"
                      >
                        View receipt
                      </Button>
                    ) : (
                      "-"
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex flex-col items-end gap-1">
                      {formatCurrency(
                        Math.round(Number(expense.amount) * 100),
                        profile.currency
                      )}
                      <Badge variant={expense.is_billable ? "default" : "secondary"}>
                        {expense.is_billable ? "Billable" : "Non-billable"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <form action={deleteExpenseAction}>
                      <input name="id" type="hidden" value={expense.id} />
                      <input
                        name="receipt_path"
                        type="hidden"
                        value={expense.receipt_path ?? ""}
                      />
                      <Button size="icon-sm" type="submit" variant="ghost">
                        <Trash2 className="size-4" />
                        <span className="sr-only">Delete expense</span>
                      </Button>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
              {!expenses.length ? (
                <TableRow>
                  <TableCell className="text-muted-foreground" colSpan={6}>
                    No expenses logged yet.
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
