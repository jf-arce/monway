import type { ComponentProps, ReactNode } from "react"
import { type Metric, SummaryCard, SummaryMetrics } from "@/components/summary-card"
import { MonthComparison } from "@/features/expenses/components/month-header"
import { ALL_EXPENSES, MONTH_SUMMARY } from "@/features/expenses/constants"
import { formatAmount } from "@/lib/money"

type MonthSummaryProps = ComponentProps<typeof MonthComparison> & {
  totalCents: number
  metrics: readonly Metric[]
  note?: string
  // En qué se fue, al lado del total
  breakdown?: ReactNode
}

function MonthSummary({ totalCents, metrics, note, breakdown, ...comparison }: MonthSummaryProps) {
  return (
    <SummaryCard region={MONTH_SUMMARY.title} label={ALL_EXPENSES.spent} value={formatAmount(totalCents)} aside={breakdown}>
      <MonthComparison {...comparison} />
      <SummaryMetrics metrics={metrics} className="mt-2 border-t pt-3" />
      {note && <p className="text-sm text-warning">{note}</p>}
    </SummaryCard>
  )
}

export { MonthSummary }
