import { cn } from "cn"
import { Link } from "react-router"
import { RECURRING_EXPENSES_PATH } from "@/config/paths"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { EXPENSES, PENDING } from "@/features/recurring-expenses/constants"
import { dueLabel } from "@/features/recurring-expenses/utils/due-label"
import { highlightState } from "@/features/recurring-expenses/utils/highlight"
import { formatAmount } from "@/lib/money"

// Lo que falta pagar en el mes, con lo que vence antes primero. Suma lo mismo que el total
function PendingList({ expenses }: { expenses: readonly RecurringExpense[] }) {
  const pending = expenses
    .filter((expense) => expense.pending_count > 0)
    .toSorted((a, b) => a.next_due_on.localeCompare(b.next_due_on))

  return (
    <ul className="flex flex-col divide-y text-sm">
      {pending.map((expense) => {
        const { text, overdue } = dueLabel(expense)
        const { amount_cents: cents, pending_count: count } = expense
        return (
          <li key={expense.id}>
            <Link
              to={RECURRING_EXPENSES_PATH}
              state={highlightState(expense.id)}
              className="flex min-h-11 items-center justify-between gap-3 rounded-md border border-transparent px-1 py-1.5 outline-none transition-colors hover:bg-muted/60 focus-visible:border-ring"
            >
              <span className="flex min-w-0 flex-col">
                <span className="font-medium wrap-anywhere">{expense.name}</span>
                <span className={cn("text-xs", overdue ? "text-warning" : "text-muted-foreground")}>
                  {text}
                  {count > 1 && ` · ${PENDING.payments(count)}`}
                </span>
              </span>
              <span className={cn("shrink-0 text-right", overdue && "text-warning")}>
                {cents === null ? EXPENSES.variableAmount : formatAmount(cents * count, expense.currency)}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export { PendingList }
