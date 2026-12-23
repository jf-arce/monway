import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Navigate, useParams } from "react-router"
import { toast } from "sonner"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { CategoryIcon } from "@/components/category-icon"
import { ExpenseImage } from "@/components/expense-image"
import { Overlay } from "@/components/overlay"
import { RECURRING_EXPENSES_PATH } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { EXPENSES_KEY } from "@/features/expenses/api/expenses"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { ImageForm } from "@/features/recurring-expenses/components/image-form"
import { EXPENSE_IMAGE } from "@/features/recurring-expenses/constants"
import { useRecurringExpenseActions } from "@/features/recurring-expenses/hooks/use-recurring-expense-actions"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

function RecurringImageOverlay() {
  const { expenseId } = useParams()
  const overlay = useRouteOverlay(RECURRING_EXPENSES_PATH)
  const queryClient = useQueryClient()
  const expenses = useQuery(recurringExpensesQuery)
  const categories = useQuery(categoriesQuery)
  const { uploadImage, removeImage } = useRecurringExpenseActions()

  if (expenses.isError) {
    return <ExpenseLoadError title={EXPENSE_IMAGE.title} overlay={overlay} onRetry={() => void expenses.refetch()} />
  }
  if (expenses.isPending || categories.isPending) return null
  const expense = expenses.data.find((candidate) => candidate.id === expenseId)
  if (!expense) return <Navigate to={RECURRING_EXPENSES_PATH} replace />

  const icon = categories.data?.find((category) => category.id === expense.category_id)?.icon
  // Sus pagos también muestran la imagen
  const done = async (message: string) => {
    await queryClient.invalidateQueries({ queryKey: [EXPENSES_KEY] })
    toast.success(message)
    overlay.close()
  }

  return (
    <Overlay {...overlay.props} title={EXPENSE_IMAGE.title} description={expense.name}>
      <ImageForm
        current={<ExpenseImage url={expense.image_url} fallback={<CategoryIcon name={icon} />} />}
        hasImage={expense.image_url !== null}
        onSave={async (image) => {
          await uploadImage.mutateAsync({ id: expense.id, image })
          await done(EXPENSE_IMAGE.saved)
        }}
        onRemove={async () => {
          await removeImage.mutateAsync(expense.id)
          await done(EXPENSE_IMAGE.removed)
        }}
      />
    </Overlay>
  )
}

export { RecurringImageOverlay }
