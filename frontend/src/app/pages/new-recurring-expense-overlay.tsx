import { useQuery } from "@tanstack/react-query"
import { type To, useSearchParams } from "react-router"
import { toast } from "sonner"
import { AddPaymentMethodDialog } from "@/app/pages/add-payment-method-dialog"
import { toMethodOptions } from "@/app/pages/method-options"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { Overlay } from "@/components/overlay"
import { categoriesQuery } from "@/features/categories/api/categories"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import type { AmountKind } from "@/features/recurring-expenses/api/recurring-expenses"
import { RecurringExpenseForm } from "@/features/recurring-expenses/components/recurring-expense-form"
import { EXPENSE_FORM, EXPENSE_KINDS } from "@/features/recurring-expenses/constants"
import { useRecurringExpenseActions } from "@/features/recurring-expenses/hooks/use-recurring-expense-actions"
import { suggestionValues } from "@/features/recurring-expenses/utils/suggestion-values"
import { toBody } from "@/features/recurring-expenses/utils/to-body"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

type NewRecurringExpenseOverlayProps = {
  // La pantalla debajo del diálogo
  back: To
  // Sin tipo, como en Primeros pasos, el formulario lo pregunta
  kind?: AmountKind
  replace?: boolean
}

function NewRecurringExpenseOverlay({ back, kind, replace = false }: NewRecurringExpenseOverlayProps) {
  const overlay = useRouteOverlay(back, { replace })
  const title = kind ? EXPENSE_KINDS[kind].add : EXPENSE_FORM.newTitle
  const [params] = useSearchParams()
  const categories = useQuery(categoriesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const { create } = useRecurringExpenseActions()

  if (categories.isError || methods.isError) {
    return (
      <ExpenseLoadError
        title={title}
        overlay={overlay}
        onRetry={() => void Promise.all([categories.refetch(), methods.refetch()])}
      />
    )
  }
  // El formulario toma sus valores iniciales una sola vez: hasta que lleguen las categorías no se muestra
  if (!categories.data || !methods.data) return null

  return (
    <Overlay {...overlay.props} title={title}>
      <RecurringExpenseForm
        categories={categories.data}
        methods={toMethodOptions(methods.data)}
        renderAddMethod={(slot) => <AddPaymentMethodDialog {...slot} />}
        initialValues={{
          ...suggestionValues(params.get("suggestion"), categories.data),
          ...(kind && { amount_kind: kind }),
        }}
        askKind={!kind}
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
