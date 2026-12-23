import { cn } from "cn"
import { Check } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"
import { SummaryCard } from "@/components/summary-card"
import { MonthComparison } from "@/features/expenses/components/month-header"
import { ALL_EXPENSES, MONTH_SUMMARY } from "@/features/expenses/constants"
import { formatAmount } from "@/lib/money"

type Metric = {
  label: string
  value: string
  // Lo que todavía pide hacer algo
  highlight?: boolean
  // Sin nada pendiente
  done?: boolean
}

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
      {metrics.length > 0 && (
        <dl className="mt-2 flex flex-col gap-2 border-t pt-3">
          {metrics.map(({ label, value, highlight, done }) => (
            <div key={label} className="flex items-baseline justify-between gap-3">
              <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
              <dd className={cn("flex items-center gap-1.5 text-right text-lg font-semibold text-balance", highlight && "text-warning")}>
                {done && <Check aria-hidden className="size-4 text-primary" />}
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {note && <p className="text-sm text-warning">{note}</p>}
    </SummaryCard>
  )
}

export { MonthSummary }
export type { Metric }
