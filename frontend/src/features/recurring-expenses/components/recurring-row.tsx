import { CircleCheck } from "lucide-react"
import type { ReactNode } from "react"
import { CategoryIcon } from "@/components/category-icon"
import { Badge } from "@/components/reui/badge"
import { ListRow } from "@/components/list-row"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { DueBadge } from "@/features/recurring-expenses/components/due-badge"
import { PaymentActions, type RowPayment } from "@/features/recurring-expenses/components/payment-actions"
import { EXPENSES, PROGRESS } from "@/features/recurring-expenses/constants"
import { dueStatus } from "@/features/recurring-expenses/utils/due-status"
import { formatDueDate } from "@/lib/format-due-date"
import { FREQUENCY_LABELS } from "@/lib/frequency"
import { formatAmount } from "@/lib/money"

type RecurringRowProps = {
  expense: RecurringExpense
  categoryIcon: string | undefined
  // Nombre del medio de pago, o undefined si el gasto no tiene
  paymentMethodName: string | undefined
  // El ícono del medio de pago llega armado: una feature no importa de otra
  methodIcon?: ReactNode
  // Sin esto no se puede marcar como pagado, como en Primeros pasos
  payment?: RowPayment
  // Ya pagado este mes: se ve atenuado, con la fecha del pago, y no pide nada
  settled: boolean
  menu: ReactNode
}

function RecurringRow({ expense, categoryIcon, paymentMethodName, methodIcon, payment, settled, menu }: RecurringRowProps) {
  const status = dueStatus(expense)
  const due = formatDueDate(expense.next_due_on)
  const value = expense.amount_cents === null ? null : formatAmount(expense.amount_cents, expense.currency)
  const when = status.days < 0 ? EXPENSES.wasDue(due) : EXPENSES.nextDue(due)

  return (
    <ListRow
      icon={<CategoryIcon name={categoryIcon} />}
      title={
        <>
          {expense.name}
          {!settled && <DueBadge status={status} />}
        </>
      }
      lead={
        <>
          <span className="inline-flex items-center gap-1.5">
            {paymentMethodName !== undefined && methodIcon}
            {paymentMethodName ?? EXPENSES.noPaymentMethod}
          </span>
          {expense.is_auto_debit && <span>· {EXPENSES.autoDebit}</span>}
        </>
      }
      details={[settled ? FREQUENCY_LABELS[expense.frequency] : `${FREQUENCY_LABELS[expense.frequency]} · ${when}`]}
      amount={value ?? EXPENSES.variableAmount}
      amountDetail={value !== null && expense.amount_kind === "variable" && EXPENSES.lastAmount}
      action={
        settled ? (
          <span className="flex items-center gap-2">
            <Badge variant="primary-light" size="xl" radius="full">
              <CircleCheck aria-hidden />
              {PROGRESS.paid}
            </Badge>
            {expense.paid_on && (
              <span className="text-sm text-muted-foreground tabular-nums">{formatDueDate(expense.paid_on)}</span>
            )}
          </span>
        ) : (
          payment && <PaymentActions expense={expense} payment={payment} />
        )
      }
      menu={menu}
    />
  )
}

export { RecurringRow }
