import { Link } from "react-router"
import { CategoryIcon } from "@/components/category-icon"
import { IconTile } from "@/components/reui/icon-tile"
import { EXPENSES } from "@/features/recurring-expenses/constants"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { formatDueDate } from "@/lib/format-due-date"
import { FREQUENCY_LABELS } from "@/lib/frequency"
import { formatAmount } from "@/lib/money"

type ExpenseCardProps = {
  expense: RecurringExpense
  to: string
  categoryIcon: string | undefined
  // Nombre del medio de pago, o undefined si el gasto no tiene
  paymentMethodName: string | undefined
}

function ExpenseCard({ expense, to, categoryIcon, paymentMethodName }: ExpenseCardProps) {
  const value = expense.amount_cents === null ? null : formatAmount(expense.amount_cents, expense.currency)
  const amount =
    value === null ? EXPENSES.variableAmount : expense.amount_kind === "variable" ? EXPENSES.lastAmount(value) : value

  return (
    <li>
      <Link
        to={to}
        aria-label={EXPENSES.edit(expense.name)}
        className="flex h-full min-h-39 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground outline-none transition-colors hover:bg-muted/50 focus-visible:border-ring"
      >
        <span className="flex items-start gap-3">
          <IconTile>
            <CategoryIcon name={categoryIcon} />
          </IconTile>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{expense.name}</span>
            <span className="truncate text-sm text-muted-foreground tabular-nums">{amount}</span>
          </span>
        </span>
        <span className="flex flex-col gap-0.5 text-sm text-muted-foreground">
          <span>
            {FREQUENCY_LABELS[expense.frequency]} · {EXPENSES.nextDue(formatDueDate(expense.next_due_on))}
          </span>
          <span className="truncate">{paymentMethodName ?? EXPENSES.noPaymentMethod}</span>
          {expense.is_auto_debit && <span>{EXPENSES.autoDebit}</span>}
        </span>
      </Link>
    </li>
  )
}

export { ExpenseCard }
