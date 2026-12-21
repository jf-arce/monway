import { useQuery } from "@tanstack/react-query"
import { type To, useSearchParams } from "react-router"
import { toast } from "sonner"
import { useRecurringPayment } from "@/app/hooks/use-recurring-payment"
import { AddPaymentMethodDialog } from "@/app/pages/add-payment-method-dialog"
import { toMethodOptions } from "@/app/pages/method-options"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { Overlay } from "@/components/overlay"
import { categoriesQuery } from "@/features/categories/api/categories"
import { RECURRING_PAYMENT } from "@/features/expenses/constants"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { RecurringExpenseForm } from "@/features/recurring-expenses/components/recurring-expense-form"
import { EXPENSE_FORM } from "@/features/recurring-expenses/constants"
import { useRecurringExpenseActions } from "@/features/recurring-expenses/hooks/use-recurring-expense-actions"
import { suggestionValues } from "@/features/recurring-expenses/utils/suggestion-values"
import { toBody } from "@/features/recurring-expenses/utils/to-body"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

type NewRecurringExpenseOverlayProps = {
  // La pantalla debajo del diálogo
  back: To
  replace?: boolean
}

function NewRecurringExpenseOverlay({ back, replace = false }: NewRecurringExpenseOverlayProps) {
  const overlay = useRouteOverlay(back, { replace })
  const [params] = useSearchParams()
  const categories = useQuery(categoriesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const { create } = useRecurringExpenseActions()
  const { payAsUsual } = useRecurringPayment()

  if (categories.isError || methods.isError) {
    return (
      <ExpenseLoadError
        title={EXPENSE_FORM.newTitle}
        overlay={overlay}
        onRetry={() => void Promise.all([categories.refetch(), methods.refetch()])}
      />
    )
  }
  // El formulario toma sus valores iniciales una sola vez: hasta que lleguen las categorías no se muestra
  if (!categories.data || !methods.data) return null

  return (
    <Overlay {...overlay.props} title={EXPENSE_FORM.newTitle}>
      <RecurringExpenseForm
        categories={categories.data}
        methods={toMethodOptions(methods.data)}
        renderAddMethod={(slot) => <AddPaymentMethodDialog {...slot} />}
        initialValues={suggestionValues(params.get("suggestion"), categories.data)}
        onSubmit={async (values) => {
          const expense = await create.mutateAsync(toBody(values))
          if (values.already_paid) {
            // El gasto ya se guardó: si el pago falla no se vuelve al formulario, porque lo cargaría dos veces
            const method = methods.data.find((candidate) => candidate.id === expense.payment_method_id)
            await payAsUsual(expense, method?.kind).catch(() => toast.error(RECURRING_PAYMENT.addedButNotPaid))
          } else {
            toast.success(EXPENSE_FORM.added)
          }
          overlay.close()
        }}
        canMarkPaid
        onCancel={overlay.close}
      />
    </Overlay>
  )
}

export { NewRecurringExpenseOverlay }
