import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { Space } from "@/config/paths"
import {
  createExpense,
  deleteExpense,
  type ExpenseBody,
  EXPENSES_KEY,
  moveExpense,
  updateExpense,
} from "@/features/expenses/api/expenses"

function useExpenseActions(space: Space) {
  const queryClient = useQueryClient()
  // Sin filtrar por espacio, porque pasar un gasto a un hogar cambia los dos
  const refresh = () => queryClient.invalidateQueries({ queryKey: [EXPENSES_KEY] })
  // El detalle de un gasto que ya no está sigue abierto mientras se cierra: pedirlo de nuevo daría 404
  const refreshWithout = (id: string) =>
    queryClient.invalidateQueries({ queryKey: [EXPENSES_KEY], predicate: ({ queryKey }) => !queryKey.includes(id) })

  return {
    create: useMutation({ mutationFn: (body: ExpenseBody) => createExpense(space, body), onSuccess: refresh }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: ExpenseBody }) => updateExpense(space, id, body),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => deleteExpense(space, id),
      onSuccess: (_, id) => refreshWithout(id),
    }),
    move: useMutation({
      mutationFn: ({ id, householdId }: { id: string; householdId: string }) => moveExpense(id, householdId),
      onSuccess: (_, { id }) => refreshWithout(id),
    }),
  }
}

export { useExpenseActions }
