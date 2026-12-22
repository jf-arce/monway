import { Minus, TrendingDown, TrendingUp } from "lucide-react"
import { cn } from "cn"
import { DAILY, MONTH_SUMMARY } from "@/features/expenses/constants"
import { formatAmount } from "@/lib/money"

type MonthHeaderProps = {
  totalCents: number
  todayCents: number
  // Contra el mes pasado a esta altura, o null si no hay con qué comparar
  difference: number | null
}

// Lo gastado en el mes como cifra principal, con cómo viene respecto del mes pasado
function MonthHeader({ totalCents, todayCents, difference }: MonthHeaderProps) {
  const amount = difference === null ? "" : formatAmount(Math.abs(difference))
  const Icon = difference === null || difference === 0 ? Minus : difference > 0 ? TrendingUp : TrendingDown
  const text =
    difference === null
      ? ""
      : difference > 0
        ? MONTH_SUMMARY.more(amount)
        : difference < 0
          ? MONTH_SUMMARY.less(amount)
          : MONTH_SUMMARY.same

  return (
    <section aria-label={MONTH_SUMMARY.title} className="flex flex-col gap-1 tabular-nums">
      <span className="text-sm text-muted-foreground">{DAILY.spent}</span>
      <span className="text-4xl font-semibold tracking-tight">{formatAmount(totalCents)}</span>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span>
          {DAILY.today} {formatAmount(todayCents)}
        </span>
        {difference !== null && (
          <span className={cn("flex items-center gap-1.5", difference > 0 ? "text-warning" : difference < 0 && "text-primary")}>
            <Icon aria-hidden className="size-4" />
            {text} {MONTH_SUMMARY.comparisonDetail}
          </span>
        )}
      </p>
    </section>
  )
}

export { MonthHeader }
