import { useQuery } from "@tanstack/react-query"
import { useSearchParams } from "react-router"
import { toast } from "sonner"
import { AddPaymentMethodDialog } from "@/app/pages/add-payment-method-dialog"
import { toMethodOptions } from "@/app/pages/method-options"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { Overlay } from "@/components/overlay"
import { PERSONAL, spacePath } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { RecurringExpenseForm } from "@/features/recurring-expenses/components/recurring-expense-form"
import { EXPENSE_FORM } from "@/features/recurring-expenses/constants"
import { useRecurringExpenseActions } from "@/features/recurring-expenses/hooks/use-recurring-expense-actions"
import { suggestionValues } from "@/features/recurring-expenses/utils/suggestion-values"
import { toBody } from "@/features/recurring-expenses/utils/to-body"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

const DEFAULT_BASE = spacePath(PERSONAL, "expenses")

// `base` es la pantalla debajo del diálogo: Gastos o el paso 2 de Primeros pasos
function NewRecurringExpenseOverlay({ base = DEFAULT_BASE }: { base?: string }) {
  const overlay = useRouteOverlay(base)
  const [params] = useSearchParams()
  const categories = useQuery(categoriesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const { create } = useRecurringExpenseActions()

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
          await create.mutateAsync(toBody(values))
          toast.success(EXPENSE_FORM.added)
          overlay.close()
        }}
        onCancel={overlay.close}
      />
    </Overlay>
  )
}

export { NewRecurringExpenseOverlay }
