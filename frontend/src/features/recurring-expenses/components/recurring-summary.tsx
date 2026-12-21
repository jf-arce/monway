import { CalendarClock, CircleCheck, Wallet } from "lucide-react"
import { StatCard, StatGrid } from "@/components/stat-card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { RecurringExpense, RecurringSummary as Totals } from "@/features/recurring-expenses/api/recurring-expenses"
import { EXPENSES, SUMMARY } from "@/features/recurring-expenses/constants"
import { dueLevel, dueStatus } from "@/features/recurring-expenses/utils/due-status"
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

// El color del próximo vencimiento sigue el de su card
const NEXT_TONES = { overdue: "destructive", urgent: "warning", near: "warning", none: "neutral" } as const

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
  const status = next && dueStatus(next)

  return (
    <section aria-label={SUMMARY.title}>
      <StatGrid>
        <StatCard
          label={SUMMARY.pending}
          value={pending.main}
          detail={
            (pending.extra || totals.missing_amount_count > 0) && (
              <>
                {pending.extra && <span className="block">{pending.extra}</span>}
                {totals.missing_amount_count > 0 && (
                  <span className="block text-warning">{SUMMARY.missing(totals.missing_amount_count)}</span>
                )}
              </>
            )
          }
          icon={Wallet}
          tone="warning"
        />
        {(totals.paid_ars_cents > 0 || totals.paid_usd_cents > 0) && (
          <StatCard label={SUMMARY.paid} value={paid.main} detail={paid.extra} icon={CircleCheck} tone="primary" />
        )}
        {next && status && (
          <StatCard
            label={SUMMARY.next}
            value={next.name}
            detail={(status.days < 0 ? EXPENSES.wasDue : EXPENSES.nextDue)(formatDueDate(next.next_due_on))}
            icon={CalendarClock}
            tone={NEXT_TONES[dueLevel(status)]}
          />
        )}
      </StatGrid>
    </section>
  )
}

export { RecurringSummary }
