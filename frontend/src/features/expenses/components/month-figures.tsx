import { Minus, TrendingDown, TrendingUp } from "lucide-react"
import { MONTH_SUMMARY } from "@/features/expenses/constants"
import { formatAmount } from "@/lib/money"

type MonthFiguresProps = {
  totalCents: number
  todayCents: number
  // Contra el mes pasado a esta altura, o null si no hay con qué comparar
  difference: number | null
}

function Comparison({ difference }: { difference: number }) {
  const Icon = difference > 0 ? TrendingUp : difference < 0 ? TrendingDown : Minus
  const amount = formatAmount(Math.abs(difference))
  return (
    <p className="flex items-start gap-2 text-sm">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      {difference > 0 ? MONTH_SUMMARY.more(amount) : difference < 0 ? MONTH_SUMMARY.less(amount) : MONTH_SUMMARY.same}
    </p>
  )
}

// Lo gastado en el mes, cómo viene y lo de hoy
function MonthFigures({ totalCents, todayCents, difference }: MonthFiguresProps) {
  return (
    <div className="flex flex-col gap-3 tabular-nums">
      <dl className="flex flex-col gap-1">
        <dt className="text-sm text-muted-foreground">{MONTH_SUMMARY.spent}</dt>
        <dd className="text-3xl font-semibold">{formatAmount(totalCents)}</dd>
      </dl>
      {difference !== null && <Comparison difference={difference} />}
      <dl className="flex items-baseline gap-2 text-sm">
        <dt className="text-muted-foreground">{MONTH_SUMMARY.today}</dt>
        <dd className="font-medium">{formatAmount(todayCents)}</dd>
      </dl>
    </div>
  )
}

export { MonthFigures }
