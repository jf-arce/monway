import { Minus, TrendingDown, TrendingUp } from "lucide-react"
import { cn } from "cn"
import type { ReactNode } from "react"
import { SummaryCard } from "@/components/summary-card"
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
  // Los atajos para volver a cargar, pegados al resumen
  children?: ReactNode
}

// Lo gastado en el mes como cifra principal, con lo de hoy y cómo viene respecto del mes pasado
function MonthHeader({ label, totalCents, todayCents, children, ...comparison }: MonthHeaderProps) {
  return (
    <SummaryCard region={MONTH_SUMMARY.title} label={label} value={formatAmount(totalCents)}>
      <p className="text-sm text-muted-foreground">
        {todayCents === 0 ? DAILY.noneToday : `${DAILY.today} ${formatAmount(todayCents)}`}
      </p>
      <MonthComparison {...comparison} />
      {children}
    </SummaryCard>
  )
}

export { MonthComparison, MonthHeader }
