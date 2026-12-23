import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  createRecurringExpense,
  deleteRecurringExpense,
  deleteRecurringImage,
  type RecurringExpenseBody,
  recurringExpensesQuery,
  updateRecurringExpense,
  uploadRecurringImage,
} from "@/features/recurring-expenses/api/recurring-expenses"

function useRecurringExpenseActions() {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: recurringExpensesQuery.queryKey })

  return {
    create: useMutation({ mutationFn: (body: RecurringExpenseBody) => createRecurringExpense(body), onSuccess: refresh }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: RecurringExpenseBody }) => updateRecurringExpense(id, body),
      onSuccess: refresh,
    }),
    uploadImage: useMutation({
      mutationFn: ({ id, image }: { id: string; image: Blob }) => uploadRecurringImage(id, image),
      onSuccess: refresh,
    }),
    removeImage: useMutation({ mutationFn: (id: string) => deleteRecurringImage(id), onSuccess: refresh }),
    remove: useMutation({
      mutationFn: (id: string) => deleteRecurringExpense(id),
      // Sin el historial del que se borró, que ya no existe
      onSuccess: (_, id) =>
        queryClient.invalidateQueries({
          queryKey: recurringExpensesQuery.queryKey,
          predicate: ({ queryKey }) => !queryKey.includes(id),
        }),
    }),
  }
}

export { useRecurringExpenseActions }
