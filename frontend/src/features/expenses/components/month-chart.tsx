import { useState } from "react"
import { CartesianGrid, Line, LineChart, XAxis } from "recharts"
import { type ChartConfig, ChartContainer, ChartTooltip } from "@/components/ui/chart"
import { MONTH_SUMMARY } from "@/features/expenses/constants"
import type { PaceDay } from "@/features/expenses/utils/month-pace"
import { formatAmount } from "@/lib/money"

// Por debajo de medio segundo, y solo al entrar (design.md)
const DRAW_MS = 400

const CONFIG = {
  current: { label: MONTH_SUMMARY.thisMonth, color: "var(--primary)" },
  previous: { label: MONTH_SUMMARY.lastMonth, color: "var(--muted-foreground)" },
} satisfies ChartConfig

const amountOf = (cents: number | null) => (cents === null ? MONTH_SUMMARY.noData : formatAmount(cents))

function DayTooltip({ active, payload, hasPrevious }: { active?: boolean; payload?: readonly { payload?: PaceDay }[]; hasPrevious: boolean }) {
  const day = payload?.[0]?.payload
  if (!active || !day) return null

  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs tabular-nums shadow-md">
      <p className="font-medium">{MONTH_SUMMARY.day(day.day)}</p>
      {day.current !== null && <p>{`${MONTH_SUMMARY.thisMonth}: ${formatAmount(day.current)}`}</p>}
      {hasPrevious && <p className="text-muted-foreground">{`${MONTH_SUMMARY.lastMonth}: ${amountOf(day.previous)}`}</p>}
    </div>
  )
}

function MonthChart({ series }: { series: PaceDay[] }) {
  const [drawn, setDrawn] = useState(false)
  const hasPrevious = series.some((day) => day.previous !== null)
  const withCurrent = series.filter((day) => day.current !== null)

  return (
    <ChartContainer config={CONFIG} className="aspect-auto h-36 w-full">
      <LineChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="day" tickLine={false} axisLine={false} minTickGap={24} />
        <ChartTooltip isAnimationActive={false} content={<DayTooltip hasPrevious={hasPrevious} />} />
        {hasPrevious && (
          <Line dataKey="previous" type="monotone" stroke="var(--color-previous)" strokeWidth={2} dot={false} isAnimationActive={false} />
        )}
        <Line
          dataKey="current"
          type="monotone"
          stroke="var(--color-current)"
          strokeWidth={2.5}
          // Con un solo día no hay línea que ver
          dot={withCurrent.length === 1}
          isAnimationActive={drawn ? false : "auto"}
          animationDuration={DRAW_MS}
          onAnimationEnd={() => setDrawn(true)}
        />
      </LineChart>
    </ChartContainer>
  )
}

export { MonthChart }
