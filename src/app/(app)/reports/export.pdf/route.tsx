import { renderToBuffer } from "@react-pdf/renderer"

import { ReportPdf } from "@/components/reports/report-pdf"
import { loadReport } from "@/lib/report-loader"
import { reportFileStamp } from "@/lib/workspace"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const report = await loadReport(url.searchParams)
  const buffer = await renderToBuffer(
    <ReportPdf
      currency={report.profile.currency}
      expenses={report.expenses}
      filters={report.filters}
      rows={report.rows}
      totals={report.totals}
    />
  )

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Disposition": `attachment; filename="tempo-report-${reportFileStamp()}.pdf"`,
      "Content-Type": "application/pdf",
    },
  })
}
