import { Minus, TrendingDown, TrendingUp } from "lucide-react"
import { cn } from "cn"
import type { ReactNode } from "react"
import { SummaryCard, SummaryMetrics } from "@/components/summary-card"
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
  oneOffCents: number
  // Los atajos para volver a cargar, a todo el ancho
  children?: ReactNode
}

const spent = (cents: number) => (cents === 0 ? DAILY.none : formatAmount(cents))

// Lo gastado en el mes como cifra principal; al lado, lo de hoy, lo puntual y cómo viene respecto del mes pasado
function MonthHeader({ label, totalCents, todayCents, oneOffCents, children, ...comparison }: MonthHeaderProps) {
  return (
    <SummaryCard
      region={MONTH_SUMMARY.title}
      label={label}
      value={formatAmount(totalCents)}
      aside={
        <div className="flex flex-col gap-2">
          <SummaryMetrics
            metrics={[
              { label: DAILY.today, value: spent(todayCents) },
              { label: DAILY.oneOffs, value: spent(oneOffCents) },
            ]}
          />
          <MonthComparison {...comparison} />
        </div>
      }
      footer={children}
    />
  )
}

export { MonthComparison, MonthHeader }
