import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { Navigate, useParams } from "react-router"
import { toast } from "sonner"
import { AddPaymentMethodDialog } from "@/app/pages/add-payment-method-dialog"
import { toMethodOptions } from "@/app/pages/method-options"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { CategoryIcon } from "@/components/category-icon"
import { ExpenseImage } from "@/components/expense-image"
import { Overlay } from "@/components/overlay"
import { RECURRING_EXPENSES_PATH } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { EXPENSES_KEY } from "@/features/expenses/api/expenses"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { AmountHistory } from "@/features/recurring-expenses/components/amount-history"
import { RecurringExpenseForm } from "@/features/recurring-expenses/components/recurring-expense-form"
import { ImageButton } from "@/features/recurring-expenses/components/image-button"
import { ImageForm } from "@/features/recurring-expenses/components/image-form"
import { EXPENSE_FORM, EXPENSE_IMAGE } from "@/features/recurring-expenses/constants"
import { useRecurringExpenseActions } from "@/features/recurring-expenses/hooks/use-recurring-expense-actions"
import { toBody } from "@/features/recurring-expenses/utils/to-body"
import { amountToText } from "@/lib/money"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

// `base` es la pantalla de abajo: Recurrentes o el paso de Primeros pasos
function EditRecurringExpenseOverlay({ base }: { base: string }) {
  const { expenseId } = useParams()
  const overlay = useRouteOverlay(base)
  const expenses = useQuery(recurringExpensesQuery)
  const categories = useQuery(categoriesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const { update, uploadImage, removeImage } = useRecurringExpenseActions()
  const queryClient = useQueryClient()
  const [editingImage, setEditingImage] = useState(false)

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
  if (!expense) return <Navigate to={base} replace />

  const icon = categories.data.find((category) => category.id === expense.category_id)?.icon

  // La imagen es personal y en Primeros pasos no se edita
  const canEditImage = base === RECURRING_EXPENSES_PATH
  const picture = <ExpenseImage url={expense.image_url} fallback={<CategoryIcon name={icon} />} />

  // Sus pagos también muestran la imagen
  const imageDone = async (message: string) => {
    await queryClient.invalidateQueries({ queryKey: [EXPENSES_KEY] })
    toast.success(message)
    setEditingImage(false)
  }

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
          toast.success(EXPENSE_FORM.saved)
          overlay.close()
        }}
        onCancel={overlay.close}
        imageButton={
          canEditImage && (
            <ImageButton name={expense.name} onClick={() => setEditingImage(true)}>
              {picture}
            </ImageButton>
          )
        }
        history={<AmountHistory expenseId={expense.id} />}
      />
      <Overlay open={editingImage} onOpenChange={setEditingImage} title={EXPENSE_IMAGE.title} description={expense.name}>
        <ImageForm
          current={picture}
          hasImage={expense.image_url !== null}
          onSave={async (image) => {
            await uploadImage.mutateAsync({ id: expense.id, image })
            await imageDone(EXPENSE_IMAGE.saved)
          }}
          onRemove={async () => {
            await removeImage.mutateAsync(expense.id)
            await imageDone(EXPENSE_IMAGE.removed)
          }}
        />
      </Overlay>
    </Overlay>
  )
}

export { EditRecurringExpenseOverlay }
