import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Navigate } from "react-router"
import { toast } from "sonner"
import { useExpenseOptions } from "@/app/hooks/use-expense-options"
import { useExpenseRoute } from "@/app/hooks/use-expense-route"
import { AddPaymentMethodDialog } from "@/app/pages/add-payment-method-dialog"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { toMethodOptions } from "@/app/pages/method-options"
import { Overlay } from "@/components/overlay"
import { expenseQuery } from "@/features/expenses/api/expenses"
import { ExpenseForm } from "@/features/expenses/components/expense-form"
import { EXPENSE_FORM } from "@/features/expenses/constants"
import { useExpenseActions } from "@/features/expenses/hooks/use-expense-actions"
import { rateToText } from "@/features/expenses/utils/rates"
import { toBody } from "@/features/expenses/utils/to-body"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { useRouteOverlay } from "@/hooks/use-route-overlay"
import { useSpace } from "@/hooks/use-space"
import { ApiError } from "@/lib/api-client"
import { amountToText } from "@/lib/money"

function EditDailyExpenseOverlay() {
  const space = useSpace()
  const { expenseId, base } = useExpenseRoute()
  const overlay = useRouteOverlay(base)
  const expense = useQuery(expenseQuery(space, expenseId))
  const options = useExpenseOptions(space)
  const queryClient = useQueryClient()
  const { update } = useExpenseActions(space)

  if (expense.error instanceof ApiError && [404, 422].includes(expense.error.status)) return <Navigate to={base} replace />
  if (expense.isError || options.isError) {
    return (
      <ExpenseLoadError
        title={EXPENSE_FORM.editTitle}
        message={EXPENSE_FORM.loadFailed}
        overlay={overlay}
        onRetry={() => void Promise.all([expense.refetch(), options.refetch()])}
      />
    )
  }
  if (!expense.data || !options.isReady || !options.categories || !options.methods) return null

  const { data } = expense
  if (!data.can_edit) return <Navigate to={base} replace />

  const { paid_by: payer, payment_method: method } = data
  // Quien pagó puede haber salido del hogar: sigue en la lista para no obligar a cambiarlo
  const payers =
    options.payers && payer && !options.payers.some((option) => option.id === payer.id)
      ? [...options.payers, payer]
      : options.payers
  // El medio es de quien cargó el gasto. En uno ajeno solo se puede dejar o quitar
  const methods = data.is_mine
    ? toMethodOptions(options.methods)
    : method
      ? toMethodOptions([{ ...method, last4: "", closing_day: null, due_day: null }])
      : []
  const methodPayerId = data.is_mine ? options.myId : method ? payer?.id : undefined

  return (
    <Overlay {...overlay.props} title={EXPENSE_FORM.editTitle}>
      <ExpenseForm
        categories={options.categories}
        methods={methods}
        renderAddMethod={data.is_mine ? (slot) => <AddPaymentMethodDialog {...slot} /> : undefined}
        payers={payers}
        methodPayerId={methodPayerId ?? "none"}
        initialValues={{
          amount: amountToText(data.amount_cents),
          currency: data.currency,
          fx_rate: data.fx_rate === null ? "" : rateToText(data.fx_rate),
          fx_source: data.fx_source ?? "oficial",
          category_id: data.category_id,
          spent_on: data.spent_on,
          payment_method_id: method?.id ?? "",
          installments: String(data.installments ?? 1),
          paid_by_id: payer?.id ?? "",
          note: data.note,
          is_one_off: data.is_one_off,
        }}
        canBeOneOff={!data.is_recurring_payment}
        submitLabel={EXPENSE_FORM.submitEdit}
        onSubmit={async (values) => {
          await update.mutateAsync({ id: data.id, body: toBody(values) })
          if (data.is_recurring_payment) await queryClient.invalidateQueries({ queryKey: recurringExpensesQuery.queryKey })
          toast.success(EXPENSE_FORM.saved)
          overlay.close()
        }}
        onCancel={overlay.close}
      />
    </Overlay>
  )
}

export { EditDailyExpenseOverlay }
