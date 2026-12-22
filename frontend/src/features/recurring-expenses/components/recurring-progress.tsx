import { PROGRESS, SUMMARY } from "@/features/recurring-expenses/constants"

type RecurringProgressProps = {
  paid: string
  // Lo que falta pagar, ya formateado
  pending: string
  total: string
  // De 0 a 1
  fraction: number
  remaining: number
  missing: number
}

// Cuánto de lo recurrente del mes ya se pagó, en una línea y una barra
function RecurringProgress({ paid, pending, total, fraction, remaining, missing }: RecurringProgressProps) {
  const percent = Math.round(Math.min(Math.max(fraction, 0), 1) * 100)

  return (
    <section aria-label={SUMMARY.title} className="flex flex-col gap-2">
      <p className="text-2xl font-semibold tabular-nums">{remaining === 0 ? PROGRESS.done : PROGRESS.left(pending)}</p>
      <p className="text-sm text-muted-foreground tabular-nums">{PROGRESS.text(paid, total, remaining)}</p>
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
      {missing > 0 && <p className="text-sm text-warning">{SUMMARY.missing(missing)}</p>}
    </section>
  )
}

export { RecurringProgress }
