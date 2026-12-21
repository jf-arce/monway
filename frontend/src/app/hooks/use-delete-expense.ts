import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import type { Space } from "@/config/paths"
import type { Expense } from "@/features/expenses/api/expenses"
import { DELETE_EXPENSE } from "@/features/expenses/constants"
import { useExpenseActions } from "@/features/expenses/hooks/use-expense-actions"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { formatAmount } from "@/lib/money"

// Borrar un gasto del día a día, desde la lista o desde su detalle
function useDeleteExpense(space: Space) {
  const queryClient = useQueryClient()
  const { remove } = useExpenseActions(space)

  return {
    removal: (expense: Expense, categoryName: string | undefined, onDeleted?: () => void) => ({
      title: DELETE_EXPENSE.title,
      description: [
        DELETE_EXPENSE.description(
          expense.note || (categoryName ?? ""),
          formatAmount(expense.amount_cents, expense.currency),
        ),
        expense.is_recurring_payment && DELETE_EXPENSE.recurringPayment,
      ]
        .filter(Boolean)
        .join(" "),
      error: DELETE_EXPENSE.failed,
      onConfirm: async () => {
        await remove.mutateAsync(expense.id)
        if (expense.is_recurring_payment) {
          await queryClient.invalidateQueries({ queryKey: recurringExpensesQuery.queryKey })
        }
        toast.success(DELETE_EXPENSE.deleted)
        onDeleted?.()
      },
    }),
  }
}

export { useDeleteExpense }
