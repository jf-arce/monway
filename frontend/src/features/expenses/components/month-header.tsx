import { Minus, TrendingDown, TrendingUp } from "lucide-react"
import { cn } from "cn"
import { DAILY, MONTH_SUMMARY } from "@/features/expenses/constants"
import { formatAmount } from "@/lib/money"

type ComparisonProps = {
  // Contra el mes anterior, o null si no hay con qué comparar
  difference: number | null
  comparisonDetail: string
  // Lo que la comparación deja afuera
  comparisonNote?: string
}

function MonthComparison({ difference, comparisonDetail, comparisonNote }: ComparisonProps) {
  if (difference === null) return null
  const amount = formatAmount(Math.abs(difference))
  const Icon = difference === 0 ? Minus : difference > 0 ? TrendingUp : TrendingDown
  const text =
    difference > 0 ? MONTH_SUMMARY.more(amount) : difference < 0 ? MONTH_SUMMARY.less(amount) : MONTH_SUMMARY.same

  return (
    <>
      <p className={cn("flex items-center gap-1.5 text-sm text-muted-foreground", difference > 0 ? "text-warning" : difference < 0 && "text-primary")}>
        <Icon aria-hidden className="size-4 shrink-0" />
        {text} {comparisonDetail}
      </p>
      {comparisonNote && <p className="text-xs text-muted-foreground">{comparisonNote}</p>}
    </>
  )
}

type MonthHeaderProps = ComparisonProps & {
  label: string
  totalCents: number
  todayCents: number
}

// Lo gastado en el mes como cifra principal, con cómo viene respecto del mes pasado
function MonthHeader({ label, totalCents, todayCents, ...comparison }: MonthHeaderProps) {
  return (
    <section aria-label={MONTH_SUMMARY.title} className="flex flex-col gap-1 tabular-nums">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-4xl font-semibold tracking-tight">{formatAmount(totalCents)}</span>
      <p className="text-sm text-muted-foreground">
        {DAILY.today} {formatAmount(todayCents)}
      </p>
      <MonthComparison {...comparison} />
    </section>
  )
}

export { MonthComparison, MonthHeader }
