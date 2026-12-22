import { cn } from "cn"
import type { ComponentProps } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { MonthComparison } from "@/features/expenses/components/month-header"
import { ALL_EXPENSES, MONTH_SUMMARY } from "@/features/expenses/constants"
import { formatAmount } from "@/lib/money"

type Metric = {
  label: string
  value: string
  // Lo que todavía pide hacer algo
  highlight?: boolean
}

type MonthSummaryProps = ComponentProps<typeof MonthComparison> & {
  totalCents: number
  metrics: readonly Metric[]
  note?: string
}

function MonthSummary({ totalCents, metrics, note, ...comparison }: MonthSummaryProps) {
  return (
    <section aria-label={MONTH_SUMMARY.title} className="tabular-nums">
      <Card>
        <CardContent className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">{ALL_EXPENSES.spent}</span>
          <span className="text-4xl font-semibold tracking-tight">{formatAmount(totalCents)}</span>
          <MonthComparison {...comparison} />
          {metrics.length > 0 && (
            <dl className="mt-3 flex flex-col gap-2 border-t pt-4 sm:grid sm:grid-cols-3 sm:gap-4">
              {metrics.map(({ label, value, highlight }) => (
                <div key={label} className="flex items-baseline justify-between gap-3 sm:flex-col sm:justify-start sm:gap-1">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className={cn("text-lg font-semibold", highlight && "text-warning")}>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {note && <p className="text-sm text-warning">{note}</p>}
        </CardContent>
      </Card>
    </section>
  )
}

export { MonthSummary }
export type { Metric }
