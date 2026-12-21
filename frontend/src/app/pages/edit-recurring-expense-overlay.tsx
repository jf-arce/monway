import { useQuery } from "@tanstack/react-query"
import { Trash2 } from "lucide-react"
import { useState } from "react"
import { Navigate, useParams } from "react-router"
import { toast } from "sonner"
import { AddPaymentMethodDialog } from "@/app/pages/add-payment-method-dialog"
import { toMethodOptions } from "@/app/pages/method-options"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Overlay } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { recurringExpensesPath } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { type AmountKind, recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { RecurringExpenseForm } from "@/features/recurring-expenses/components/recurring-expense-form"
import { DELETE_EXPENSE, EXPENSE_FORM } from "@/features/recurring-expenses/constants"
import { useRecurringExpenseActions } from "@/features/recurring-expenses/hooks/use-recurring-expense-actions"
import { toBody } from "@/features/recurring-expenses/utils/to-body"
import { amountToText } from "@/lib/money"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

// `base` fija la pantalla de abajo; sin ella se vuelve a la pestaña del tipo que quedó guardado
function EditRecurringExpenseOverlay({ kind = "fixed", base }: { kind?: AmountKind; base?: string }) {
  const { expenseId } = useParams()
  const [savedKind, setSavedKind] = useState(kind)
  const back = base ?? recurringExpensesPath(savedKind)
  const overlay = useRouteOverlay(back)
  const expenses = useQuery(recurringExpensesQuery)
  const categories = useQuery(categoriesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const { update, remove } = useRecurringExpenseActions()
  const [confirming, setConfirming] = useState(false)

  if (expenses.isError || categories.isError || methods.isError) {
    return (
      <ExpenseLoadError
        title={EXPENSE_FORM.editTitle}
        overlay={overlay}
        onRetry={() => void Promise.all([expenses.refetch(), categories.refetch(), methods.refetch()])}
      />
    )
  }
  if (expenses.isPending || !categories.data || !methods.data) return null
  const expense = expenses.data?.find((candidate) => candidate.id === expenseId)
  if (!expense) return <Navigate to={back} replace />

  return (
    <Overlay {...overlay.props} title={EXPENSE_FORM.editTitle}>
      <RecurringExpenseForm
        categories={categories.data}
        methods={toMethodOptions(methods.data)}
        renderAddMethod={(slot) => <AddPaymentMethodDialog {...slot} />}
        initialValues={{
          name: expense.name,
          category_id: expense.category_id,
          amount_kind: expense.amount_kind,
          amount: expense.amount_cents === null ? "" : amountToText(expense.amount_cents),
          currency: expense.currency,
          frequency: expense.frequency,
          // Se muestra el próximo pago, no la fecha con la que se cargó
          starts_on: expense.next_due_on,
          payment_method_id: expense.payment_method_id ?? "",
          is_auto_debit: expense.is_auto_debit,
        }}
        submitLabel={EXPENSE_FORM.submitEdit}
        onSubmit={async (values) => {
          // Sin cambios en la fecha ni en la frecuencia se conserva la original: un 31 que cayó en febrero tiene que volver a ser 31.
          // Si cambió la frecuencia, el próximo pago que se vio es el que vale
          const unchanged = values.starts_on === expense.next_due_on && values.frequency === expense.frequency
          const startsOn = unchanged ? expense.starts_on : values.starts_on
          await update.mutateAsync({ id: expense.id, body: toBody({ ...values, starts_on: startsOn }) })
          setSavedKind(values.amount_kind)
          toast.success(EXPENSE_FORM.saved)
          overlay.close()
        }}
        onCancel={overlay.close}
        extraAction={
          <Button
            type="button"
            variant="destructive"
            size="lg"
            className="lg:mr-auto"
            onClick={() => setConfirming(true)}
          >
            <Trash2 aria-hidden />
            {DELETE_EXPENSE.action}
          </Button>
        }
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={DELETE_EXPENSE.title}
        description={DELETE_EXPENSE.description(expense.name)}
        confirmLabel={DELETE_EXPENSE.confirm}
        cancelLabel={DELETE_EXPENSE.cancel}
        onConfirm={async () => {
          await remove.mutateAsync(expense.id)
          toast.success(DELETE_EXPENSE.deleted)
          overlay.close()
        }}
        errorMessage={() => DELETE_EXPENSE.failed}
      />
    </Overlay>
  )
}

export { EditRecurringExpenseOverlay }
