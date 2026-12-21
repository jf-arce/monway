import { useQuery } from "@tanstack/react-query"
import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { recurringExpenseAmountsQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { AMOUNT_HISTORY } from "@/features/recurring-expenses/constants"
import { amountChanges } from "@/features/recurring-expenses/utils/amount-changes"
import { formatDueDate } from "@/lib/format-due-date"
import { formatAmount } from "@/lib/money"

const SHOWN_AT_FIRST = 6

function AmountHistory({ expenseId }: { expenseId: string }) {
  const titleId = useId()
  const amounts = useQuery(recurringExpenseAmountsQuery(expenseId))
  const [showAll, setShowAll] = useState(false)

  if (amounts.isError) return <p className="text-sm text-muted-foreground">{AMOUNT_HISTORY.loadFailed}</p>
  if (!amounts.data || amounts.data.length === 0) return null

  const changes = amountChanges(amounts.data)
  const shown = showAll ? changes : changes.slice(0, SHOWN_AT_FIRST)

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-1">
      <h3 id={titleId} className="text-sm font-medium">
        {AMOUNT_HISTORY.title}
      </h3>
      <ul className="flex flex-col divide-y text-sm tabular-nums">
        {shown.map(({ id, recorded_on: day, amount_cents: cents, currency, change }) => (
          <li key={id} className="flex items-center justify-between gap-4 py-2">
            <span className="text-muted-foreground">{formatDueDate(day)}</span>
            <span className="flex items-baseline gap-2">
              {change !== null && <span className="text-muted-foreground">{change}</span>}
              <span>{formatAmount(cents, currency)}</span>
            </span>
          </li>
        ))}
      </ul>
      {changes.length > shown.length && (
        <Button type="button" variant="outline" onClick={() => setShowAll(true)}>
          {AMOUNT_HISTORY.showAll}
        </Button>
      )}
    </section>
  )
}

export { AmountHistory }
