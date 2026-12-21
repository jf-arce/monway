import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Navigate, useParams } from "react-router"
import { useRecurringPayment } from "@/app/hooks/use-recurring-payment"
import { AddPaymentMethodDialog } from "@/app/pages/add-payment-method-dialog"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { toMethodOptions } from "@/app/pages/method-options"
import { Overlay } from "@/components/overlay"
import { RECURRING_EXPENSES_PATH } from "@/config/paths"
import { ExpenseForm } from "@/features/expenses/components/expense-form"
import { EXPENSE_FORM, RECURRING_PAYMENT } from "@/features/expenses/constants"
import { isoDay } from "@/features/expenses/utils/months"
import { paymentNote } from "@/features/expenses/utils/payment-note"
import { toBody } from "@/features/expenses/utils/to-body"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { useRouteOverlay } from "@/hooks/use-route-overlay"
import { formatDueDate } from "@/lib/format-due-date"
import { amountToText } from "@/lib/money"

function PayRecurringExpenseOverlay() {
  const { expenseId } = useParams()
  const overlay = useRouteOverlay(RECURRING_EXPENSES_PATH)
  const expenses = useQuery(recurringExpensesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const { pay } = useRecurringPayment()
  const found = expenses.data?.find((candidate) => candidate.id === expenseId)
  // Al guardar, la lista ya trae el vencimiento siguiente mientras el diálogo se cierra: se queda con el que se abrió
  const [opened, setOpened] = useState(found)
  if (!opened && found) setOpened(found)
  const expense = opened ?? found

  if (expenses.isError || methods.isError) {
    return (
      <ExpenseLoadError
        title={RECURRING_PAYMENT.title}
        message={EXPENSE_FORM.loadFailed}
        overlay={overlay}
        onRetry={() => void Promise.all([expenses.refetch(), methods.refetch()])}
      />
    )
  }
  if (expenses.isPending || !methods.data) return null
  if (!expense) return <Navigate to={RECURRING_EXPENSES_PATH} replace />

  const today = isoDay(new Date())
  const wasDebited = expense.is_auto_debit && expense.next_due_on <= today

  return (
    <Overlay
      {...overlay.props}
      title={RECURRING_PAYMENT.title}
      description={RECURRING_PAYMENT.description(expense.name, formatDueDate(expense.next_due_on))}
    >
      <ExpenseForm
        isRecurringPayment
        categories={[]}
        methods={toMethodOptions(methods.data)}
        renderAddMethod={(slot) => <AddPaymentMethodDialog {...slot} />}
        initialValues={{
          amount: expense.amount_cents === null ? "" : amountToText(expense.amount_cents),
          currency: expense.currency,
          category_id: expense.category_id,
          payment_method_id: expense.payment_method_id ?? "",
          spent_on: wasDebited ? expense.next_due_on : today,
          note: paymentNote(expense.name),
        }}
        submitLabel={RECURRING_PAYMENT.submit}
        onSubmit={async (values) => {
          await pay(expense, { ...toBody(values), due_on: expense.next_due_on })
          overlay.close()
        }}
        onCancel={overlay.close}
      />
    </Overlay>
  )
}

export { PayRecurringExpenseOverlay }
