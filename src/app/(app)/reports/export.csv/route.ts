import { loadReport } from "@/lib/report-loader"
import { toCsv } from "@/lib/reports"
import { reportFileStamp } from "@/lib/workspace"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const report = await loadReport(url.searchParams)
  const csv = toCsv(report.rows, report.expenses, report.profile.currency)

  return new Response(csv, {
    headers: {
      "Content-Disposition": `attachment; filename="tempo-report-${reportFileStamp()}.csv"`,
      "Content-Type": "text/csv; charset=utf-8",
    },
  })
}
