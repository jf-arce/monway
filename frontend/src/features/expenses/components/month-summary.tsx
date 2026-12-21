import { TrendingUp } from "lucide-react"
import { lazy, Suspense } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { MonthFigures } from "@/features/expenses/components/month-figures"
import { MONTH_SUMMARY } from "@/features/expenses/constants"
import type { PaceDay, Rise } from "@/features/expenses/utils/month-pace"
import { formatAmount } from "@/lib/money"

// El gráfico trae Recharts: va en un chunk aparte para no demorar la pantalla
const MonthChart = lazy(async () => ({ default: (await import("@/features/expenses/components/month-chart")).MonthChart }))

type MonthSummaryProps = {
  totalCents: number
  todayCents: number
  difference: number | null
  series: PaceDay[]
  rises: (Rise & { name: string })[]
  selected: string | null
  onSelect: (categoryId: string | null) => void
}

// Los mismos datos del gráfico, para quien no lo ve
function ChartTable({ series }: { series: PaceDay[] }) {
  return (
    <table className="sr-only">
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
  )
}

function MonthSummary({ totalCents, todayCents, difference, series, rises, selected, onSelect }: MonthSummaryProps) {
  return (
    <section aria-label={MONTH_SUMMARY.title} className="@container">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 @2xl:flex-row @2xl:items-center @2xl:gap-8">
            <div className="@2xl:w-64 @2xl:shrink-0">
              <MonthFigures totalCents={totalCents} todayCents={todayCents} difference={difference} />
            </div>
            <figure className="flex min-w-0 flex-1 flex-col gap-1">
              <Suspense fallback={<Skeleton className="h-36" aria-busy />}>
                <MonthChart series={series} />
              </Suspense>
              <figcaption className="text-xs text-muted-foreground">
                {difference === null ? MONTH_SUMMARY.chartNote : MONTH_SUMMARY.chartNoteCompared}
              </figcaption>
              <ChartTable series={series} />
            </figure>
          </div>
          {rises.length > 0 && (
            <div className="flex flex-col gap-2 border-t pt-4">
              <h2 className="text-sm text-muted-foreground">{MONTH_SUMMARY.changes}</h2>
              <ul className="flex flex-wrap gap-2">
                {rises.map((rise) => (
                  <li key={rise.categoryId}>
                    <Button
                      variant="outline"
                      aria-pressed={selected === rise.categoryId}
                      className="h-auto min-h-(--input-button-height) rounded-full tabular-nums whitespace-normal aria-pressed:border-primary"
                      onClick={() => onSelect(selected === rise.categoryId ? null : rise.categoryId)}
                    >
                      <TrendingUp aria-hidden />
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
