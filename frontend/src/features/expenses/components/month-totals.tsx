import { Card, CardContent } from "@/components/ui/card"
import { formatAmount } from "@/lib/money"

type MonthTotalsProps = { totals: readonly { label: string; cents: number }[] }

function MonthTotals({ totals }: MonthTotalsProps) {
  return (
    <Card>
      <CardContent>
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          {totals.map(({ label, cents }) => (
            <div key={label} className="flex flex-col gap-1">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{formatAmount(cents)}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}

export { MonthTotals }
