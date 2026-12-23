import { CircleCheck } from "lucide-react"
import { type Metric, SummaryCard, SummaryMetrics } from "@/components/summary-card"
import { PROGRESS, SUMMARY } from "@/features/recurring-expenses/constants"

type NextPayment = { name: string; detail: string; overdue: boolean }

type RecurringProgressProps = {
  paid: string
  // Lo que falta pagar, ya formateado
  pending: string
  total: string
  // De 0 a 1
  fraction: number
  remaining: number
  missing: number
  // Sin pagos en el mes
  nothingPaid: boolean
  next?: NextPayment
}

// Cuánto de lo recurrente del mes falta pagar. La barra aparece solo si falta algo
function RecurringProgress({ paid, pending, total, fraction, remaining, missing, nothingPaid, next }: RecurringProgressProps) {
  const percent = Math.round(Math.min(Math.max(fraction, 0), 1) * 100)
  const done = remaining === 0
  const metrics: Metric[] = []
  if (next) {
    metrics.push({ label: PROGRESS.nextPayment, value: next.name, detail: next.detail, highlight: next.overdue })
  }
  // Sin nada pendiente, la cifra principal ya es lo pagado
  if (!done) metrics.push({ label: PROGRESS.paid, value: PROGRESS.paidOf(paid, total) })

  return (
    <SummaryCard
      region={SUMMARY.title}
      label={
        done ? (
          <>
            <CircleCheck aria-hidden className="size-4 shrink-0 text-primary" />
            {nothingPaid ? PROGRESS.nothingDue : PROGRESS.done}
          </>
        ) : (
          PROGRESS.left
        )
      }
      value={done ? paid : pending}
      aside={metrics.length > 0 && <SummaryMetrics metrics={metrics} />}
    >
      {!done && (
        <div
          role="progressbar"
          aria-label={PROGRESS.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-2.5 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
        </div>
      )}
      {missing > 0 && <p className="text-sm text-warning">{SUMMARY.missing(missing)}</p>}
    </SummaryCard>
  )
}

export { RecurringProgress }
export type { NextPayment }
