import { useState } from "react"
import { Link } from "react-router"
import { ActionsMenu } from "@/components/actions-menu"
import { CategoryIcon } from "@/components/category-icon"
import { IconTile } from "@/components/reui/icon-tile"
import { Button, buttonVariants } from "@/components/ui/button"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { DueBadge } from "@/features/recurring-expenses/components/due-badge"
import { DELETE_EXPENSE, EXPENSES } from "@/features/recurring-expenses/constants"
import { dueStatus } from "@/features/recurring-expenses/utils/due-status"
import { formatDueDate } from "@/lib/format-due-date"
import { FREQUENCY_LABELS } from "@/lib/frequency"
import { formatAmount } from "@/lib/money"

type ExpenseCardProps = {
  expense: RecurringExpense
  editTo: string
  onDelete: (expense: RecurringExpense) => Promise<void>
  categoryIcon: string | undefined
  // Nombre del medio de pago, o undefined si el gasto no tiene
  paymentMethodName: string | undefined
  // Sin esto no se puede marcar como pagado, como en Primeros pasos
  payment?: CardPayment
}

type CardPayment = {
  to: string
  // Da por hecho el débito con el monto de siempre
  onConfirmDebit: () => Promise<void>
}

function PaymentActions({ expense, payment }: { expense: RecurringExpense; payment: CardPayment }) {
  const [isSaving, setIsSaving] = useState(false)
  const status = dueStatus(expense)
  const isDue = status.days <= 0
  const isDebited = status.kind === "debited"

  async function confirmDebit() {
    setIsSaving(true)
    try {
      await payment.onConfirmDebit()
    } finally {
      setIsSaving(false)
    }
  }

  // Si el monto cambia en cada pago hay que escribirlo, así que va al diálogo
  if (isDebited && expense.amount_kind === "fixed") {
    return (
      <>
        <Button
          className="flex-1"
          disabled={isSaving}
          aria-busy={isSaving}
          aria-label={EXPENSES.actionAria(EXPENSES.debited, expense.name)}
          onClick={() => void confirmDebit()}
        >
          {EXPENSES.debited}
        </Button>
        <Link
          to={payment.to}
          aria-label={EXPENSES.actionAria(EXPENSES.otherAmount, expense.name)}
          className={buttonVariants({ variant: "outline", className: "flex-1" })}
        >
          {EXPENSES.otherAmount}
        </Link>
      </>
    )
  }

  const label = isDebited ? EXPENSES.debited : EXPENSES.paid
  return (
    <Link
      to={payment.to}
      aria-label={EXPENSES.actionAria(label, expense.name)}
      className={buttonVariants({ variant: isDue ? "default" : "outline", className: "flex-1" })}
    >
      {label}
    </Link>
  )
}

function ExpenseCard({ expense, editTo, onDelete, categoryIcon, paymentMethodName, payment }: ExpenseCardProps) {
  const value = expense.amount_cents === null ? null : formatAmount(expense.amount_cents, expense.currency)
  const amount =
    value === null ? EXPENSES.variableAmount : expense.amount_kind === "variable" ? EXPENSES.lastAmount(value) : value
  const status = dueStatus(expense)
  const due = formatDueDate(expense.next_due_on)

  return (
    <li
      aria-label={expense.name}
      className="flex min-h-39 flex-col rounded-xl border bg-card text-card-foreground"
    >
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <IconTile>
            <CategoryIcon name={categoryIcon} />
          </IconTile>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-medium">{expense.name}</span>
            <span className="truncate text-sm text-muted-foreground tabular-nums">{amount}</span>
          </span>
          <DueBadge status={status} />
          <ActionsMenu
            name={expense.name}
            editTo={editTo}
            className="-mt-2 -mr-2"
            removal={{
              title: DELETE_EXPENSE.title,
              description: DELETE_EXPENSE.description(expense.name),
              error: DELETE_EXPENSE.failed,
              onConfirm: () => onDelete(expense),
            }}
          />
        </div>
        <div className="flex flex-col gap-0.5 text-sm text-muted-foreground">
          <span>
            {FREQUENCY_LABELS[expense.frequency]} · {status.days < 0 ? EXPENSES.wasDue(due) : EXPENSES.nextDue(due)}
          </span>
          <span className="truncate">{paymentMethodName ?? EXPENSES.noPaymentMethod}</span>
          {expense.is_auto_debit && <span>{EXPENSES.autoDebit}</span>}
        </div>
      </div>
      {payment && (
        <div className="flex gap-2 px-4 pb-4">
          <PaymentActions expense={expense} payment={payment} />
        </div>
      )}
    </li>
  )
}

export { ExpenseCard }
export type { CardPayment }
