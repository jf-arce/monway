import { CircleAlert } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { RecurringExpense, RecurringSummary as Totals } from "@/features/recurring-expenses/api/recurring-expenses"
import { SUMMARY } from "@/features/recurring-expenses/constants"
import { dueStatus } from "@/features/recurring-expenses/utils/due-status"
import { formatDueDate } from "@/lib/format-due-date"
import { formatAmount } from "@/lib/money"

type RecurringSummaryProps = {
  totals: Totals | undefined
  isError: boolean
  onRetry: () => void
  // El que vence antes, vencido incluido
  next: RecurringExpense | undefined
}

// Los pesos adelante y los dólares aparte, porque no se suman. Si solo hay dólares, son la cifra principal
function amounts(ars: number, usd: number) {
  if (ars === 0 && usd > 0) return { main: formatAmount(usd, "USD"), extra: undefined }
  return { main: formatAmount(ars), extra: usd > 0 ? SUMMARY.dollars(formatAmount(usd, "USD")) : undefined }
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="flex flex-col tabular-nums">{children}</dd>
    </div>
  )
}

function nextLabel(expense: RecurringExpense) {
  const label = dueStatus(expense).days < 0 ? SUMMARY.wasDue : SUMMARY.due
  return label(expense.name, formatDueDate(expense.next_due_on))
}

function RecurringSummary({ totals, isError, onRetry, next }: RecurringSummaryProps) {
  if (isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert">{SUMMARY.loadFailed}</p>
        <Button variant="outline" onClick={onRetry}>
          {SUMMARY.retry}
        </Button>
      </div>
    )
  }
  if (!totals) return <Skeleton className="h-28 rounded-xl" aria-busy />

  const pending = amounts(totals.pending_ars_cents, totals.pending_usd_cents)
  const paid = amounts(totals.paid_ars_cents, totals.paid_usd_cents)

  return (
    <section aria-label={SUMMARY.title}>
      <Card>
        <CardContent className="flex flex-col gap-4">
          <dl className="flex flex-wrap items-start gap-x-10 gap-y-4">
            <Figure label={SUMMARY.pending}>
              <span className="text-3xl font-semibold">{pending.main}</span>
              {pending.extra && <span className="text-sm text-muted-foreground">{pending.extra}</span>}
            </Figure>
            {(totals.paid_ars_cents > 0 || totals.paid_usd_cents > 0) && (
              <Figure label={SUMMARY.paid}>
                <span className="text-lg font-medium">{paid.main}</span>
                {paid.extra && <span className="text-sm text-muted-foreground">{paid.extra}</span>}
              </Figure>
            )}
            {next && (
              <Figure label={SUMMARY.next}>
                <span className="text-lg font-medium wrap-anywhere">{nextLabel(next)}</span>
              </Figure>
            )}
          </dl>
          {totals.missing_amount_count > 0 && (
            <p className="flex items-center gap-2 text-sm text-warning">
              <CircleAlert aria-hidden className="size-4 shrink-0" />
              {SUMMARY.missing(totals.missing_amount_count)}
            </p>
          )}
        </CardContent>
      </Card>
    </section>
  )
}

export { RecurringSummary }
