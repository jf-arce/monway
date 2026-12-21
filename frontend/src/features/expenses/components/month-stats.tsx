import { CalendarDays, Minus, TrendingDown, TrendingUp, Wallet } from "lucide-react"
import { StatCard, StatGrid } from "@/components/stat-card"
import { MONTH_SUMMARY } from "@/features/expenses/constants"
import { formatAmount } from "@/lib/money"

type MonthStatsProps = {
  totalCents: number
  todayCents: number
  todayCount: number
  // Contra el mes pasado a esta altura, o null si no hay con qué comparar
  difference: number | null
}

function ComparisonCard({ difference }: { difference: number }) {
  const amount = formatAmount(Math.abs(difference))
  const value = difference > 0 ? MONTH_SUMMARY.more(amount) : difference < 0 ? MONTH_SUMMARY.less(amount) : MONTH_SUMMARY.same
  return (
    <StatCard
      label={MONTH_SUMMARY.comparison}
      value={value}
      detail={MONTH_SUMMARY.comparisonDetail}
      icon={difference > 0 ? TrendingUp : difference < 0 ? TrendingDown : Minus}
      tone={difference > 0 ? "warning" : difference < 0 ? "primary" : "neutral"}
    />
  )
}

// Lo gastado en el mes, cómo viene y lo de hoy
function MonthStats({ totalCents, todayCents, todayCount, difference }: MonthStatsProps) {
  return (
    <StatGrid>
      <StatCard label={MONTH_SUMMARY.spent} value={formatAmount(totalCents)} icon={Wallet} tone="primary" />
      {difference !== null && <ComparisonCard difference={difference} />}
      <StatCard
        label={MONTH_SUMMARY.today}
        value={formatAmount(todayCents)}
        detail={MONTH_SUMMARY.todayCount(todayCount)}
        icon={CalendarDays}
      />
    </StatGrid>
  )
}

export { MonthStats }
