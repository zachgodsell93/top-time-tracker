import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer"

import type { ReportFilters, ReportRow } from "@/lib/reports"
import { formatCurrency, secondsToHours } from "@/lib/time"
import type { ExpenseRow } from "@/lib/workspace"

const styles = StyleSheet.create({
  body: {
    color: "#0f172a",
    fontFamily: "Helvetica",
    fontSize: 10,
    padding: 32,
  },
  brand: {
    color: "#0284c7",
    fontSize: 22,
    fontWeight: 700,
  },
  filter: {
    color: "#475569",
    marginTop: 4,
  },
  header: {
    borderBottomColor: "#bae6fd",
    borderBottomWidth: 1,
    marginBottom: 20,
    paddingBottom: 12,
  },
  row: {
    borderBottomColor: "#e2e8f0",
    borderBottomWidth: 1,
    flexDirection: "row",
    paddingVertical: 6,
  },
  tableHead: {
    backgroundColor: "#f0f9ff",
    color: "#0369a1",
    fontWeight: 700,
  },
  title: {
    fontSize: 14,
    fontWeight: 700,
    marginBottom: 8,
    marginTop: 16,
  },
  total: {
    backgroundColor: "#f8fafc",
    borderRadius: 4,
    flexGrow: 1,
    padding: 8,
  },
  totals: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
})

function Cell({
  children,
  grow = 1,
  right = false,
}: {
  children: React.ReactNode
  grow?: number
  right?: boolean
}) {
  return (
    <Text style={{ flexGrow: grow, textAlign: right ? "right" : "left" }}>
      {children}
    </Text>
  )
}

export function ReportPdf({
  currency,
  expenses,
  filters,
  rows,
  totals,
}: {
  currency: string
  expenses: ExpenseRow[]
  filters: ReportFilters
  rows: ReportRow[]
  totals: {
    amountCents: number
    billableSeconds: number
    expenseCents: number
    nonBillableSeconds: number
    roundedSeconds: number
  }
}) {
  return (
    <Document>
      <Page size="A4" style={styles.body}>
        <View style={styles.header}>
          <Text style={styles.brand}>Tempo report</Text>
          <Text style={styles.filter}>
            {filters.from} to {filters.to} grouped by {filters.group_by}
          </Text>
        </View>

        <View style={styles.totals}>
          <View style={styles.total}>
            <Text>Total hours</Text>
            <Text>{secondsToHours(totals.roundedSeconds).toFixed(2)}</Text>
          </View>
          <View style={styles.total}>
            <Text>Billable hours</Text>
            <Text>{secondsToHours(totals.billableSeconds).toFixed(2)}</Text>
          </View>
          <View style={styles.total}>
            <Text>Billable amount</Text>
            <Text>{formatCurrency(totals.amountCents, currency)}</Text>
          </View>
        </View>

        <Text style={styles.title}>Hours</Text>
        <View style={[styles.row, styles.tableHead]}>
          <Cell grow={2}>Group</Cell>
          <Cell right>Raw</Cell>
          <Cell right>Rounded</Cell>
          <Cell right>Amount</Cell>
        </View>
        {rows.map((row) => (
          <View key={row.key} style={styles.row}>
            <Cell grow={2}>{row.label}</Cell>
            <Cell right>{secondsToHours(row.rawSeconds).toFixed(2)}</Cell>
            <Cell right>{secondsToHours(row.roundedSeconds).toFixed(2)}</Cell>
            <Cell right>{formatCurrency(row.amountCents, currency)}</Cell>
          </View>
        ))}

        {expenses.length ? (
          <>
            <Text style={styles.title}>Expenses</Text>
            <View style={[styles.row, styles.tableHead]}>
              <Cell>Date</Cell>
              <Cell grow={2}>Project</Cell>
              <Cell>Category</Cell>
              <Cell right>Amount</Cell>
            </View>
            {expenses.map((expense) => (
              <View key={expense.id} style={styles.row}>
                <Cell>{expense.spent_date}</Cell>
                <Cell grow={2}>{expense.projects?.name ?? ""}</Cell>
                <Cell>{expense.category}</Cell>
                <Cell right>
                  {formatCurrency(
                    Math.round(Number(expense.amount) * 100),
                    currency
                  )}
                </Cell>
              </View>
            ))}
          </>
        ) : null}
      </Page>
    </Document>
  )
}
