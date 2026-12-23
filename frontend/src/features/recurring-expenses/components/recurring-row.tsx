import { CircleCheck } from "lucide-react"
import type { ReactNode } from "react"
import { CategoryIcon } from "@/components/category-icon"
import { ExpenseImage } from "@/components/expense-image"
import { ImageButton } from "@/features/recurring-expenses/components/image-button"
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
  // Con esto el recuadro de la izquierda abre la personalización
  imagePath?: string
  highlighted?: boolean
}

// Con débito automático no hay nada que pagar: la fecha dice cuándo se cobra
function whenLabel({ next_due_on, is_auto_debit }: RecurringExpense, days: number) {
  const date = formatDueDate(next_due_on)
  if (is_auto_debit) return days < 0 ? EXPENSES.wasDebitedOn(date) : EXPENSES.debitsOn(date)
  return days < 0 ? EXPENSES.wasDue(date) : EXPENSES.nextDue(date)
}

function RecurringRow({ expense, categoryIcon, paymentMethodName, methodIcon, payment, settled, menu, imagePath, highlighted }: RecurringRowProps) {
  const status = dueStatus(expense)
  const picture = <ExpenseImage url={expense.image_url} fallback={<CategoryIcon name={categoryIcon} />} />
  const value = expense.amount_cents === null ? null : formatAmount(expense.amount_cents, expense.currency)

  return (
    <ListRow
      icon={picture}
      media={imagePath && <ImageButton to={imagePath} name={expense.name}>{picture}</ImageButton>}
      dimmed={settled}
      highlighted={highlighted}
      title={expense.name}
      badges={!settled && status.kind !== "later" && <DueBadge status={status} />}
      lead={
        // La fecha va primero: es lo que se busca. El medio se corta si no entra
        <>
          <span className="shrink-0">{whenLabel(expense, status.days)}</span>
          <span aria-hidden>·</span>
          <span className="flex min-w-0 items-center gap-1.5">
            {paymentMethodName !== undefined && methodIcon}
            <span className="truncate">{paymentMethodName ?? EXPENSES.noPaymentMethod}</span>
          </span>
        </>
      }
      // Aparte, para no dejar sin lugar al medio
      details={expense.frequency === "monthly" ? [] : [FREQUENCY_LABELS[expense.frequency]]}
      amount={value ?? EXPENSES.variableAmount}
      amountDetail={!settled && value !== null && expense.amount_kind === "variable" && EXPENSES.lastAmount}
      action={
        settled ? (
          <Badge variant="secondary" size="xl" radius="full" className="text-muted-foreground tabular-nums">
            <CircleCheck aria-hidden />
            {PROGRESS.paid}
            {expense.paid_on && ` · ${formatDueDate(expense.paid_on)}`}
          </Badge>
        ) : (
          payment && <PaymentActions expense={expense} payment={payment} />
        )
      }
      menu={menu}
    />
  )
}

export { RecurringRow }
