import { TrendingUp } from "lucide-react"
import { lazy, Suspense } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { MonthStats } from "@/features/expenses/components/month-stats"
import { MONTH_SUMMARY } from "@/features/expenses/constants"
import type { PaceDay, Rise } from "@/features/expenses/utils/month-pace"
import { formatAmount } from "@/lib/money"

// El gráfico trae Recharts: va en un chunk aparte para no demorar la pantalla
const MonthChart = lazy(async () => ({ default: (await import("@/features/expenses/components/month-chart")).MonthChart }))

type MonthSummaryProps = {
  totalCents: number
  todayCents: number
  todayCount: number
  difference: number | null
  series: PaceDay[]
  rises: (Rise & { name: string })[]
  selected: string | null
  onSelect: (categoryId: string | null) => void
}

// Los mismos datos del gráfico, para quien no lo ve
function ChartTable({ series }: { series: PaceDay[] }) {
  // Una tabla no respeta el tamaño de `sr-only`: se oculta el contenedor
  return (
    <div className="sr-only">
      <table>
        <caption>{MONTH_SUMMARY.chart}</caption>
        <thead>
          <tr>
            <th />
            <th>{MONTH_SUMMARY.thisMonth}</th>
            <th>{MONTH_SUMMARY.lastMonth}</th>
          </tr>
        </thead>
        <tbody>
          {series.map(({ day, current, previous }) => (
            <tr key={day}>
              <th>{MONTH_SUMMARY.day(day)}</th>
              <td>{current === null ? MONTH_SUMMARY.noData : formatAmount(current)}</td>
              <td>{previous === null ? MONTH_SUMMARY.noData : formatAmount(previous)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function MonthSummary({ totalCents, todayCents, todayCount, difference, series, rises, selected, onSelect }: MonthSummaryProps) {
  return (
    <section aria-label={MONTH_SUMMARY.title} className="flex flex-col gap-3">
      <MonthStats totalCents={totalCents} todayCents={todayCents} todayCount={todayCount} difference={difference} />
      <Card>
        <CardContent className="flex flex-col gap-4">
          <figure className="flex min-w-0 flex-col gap-2">
            <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="font-medium">{MONTH_SUMMARY.chart}</span>
              <span className="text-xs text-muted-foreground">
                {difference === null ? MONTH_SUMMARY.chartNote : MONTH_SUMMARY.chartNoteCompared}
              </span>
            </figcaption>
            <Suspense fallback={<Skeleton className="h-48" aria-busy />}>
              <MonthChart series={series} />
            </Suspense>
            <ChartTable series={series} />
          </figure>
          {rises.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              <h2 className="mr-1 text-sm text-muted-foreground">{MONTH_SUMMARY.changes}</h2>
              <ul className="flex flex-wrap gap-2">
                {rises.map((rise) => (
                  <li key={rise.categoryId}>
                    <Button
                      variant="outline"
                      aria-pressed={selected === rise.categoryId}
                      className="h-auto min-h-(--input-button-height) rounded-full whitespace-normal tabular-nums aria-pressed:border-primary"
                      onClick={() => onSelect(selected === rise.categoryId ? null : rise.categoryId)}
                    >
                      <TrendingUp aria-hidden className="text-warning" />
                      {MONTH_SUMMARY.rise(rise.name, formatAmount(rise.cents))}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  )
}

export { MonthSummary }
