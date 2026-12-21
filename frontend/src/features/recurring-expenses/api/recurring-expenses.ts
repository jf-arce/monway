import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import { PERSONAL } from "@/config/paths"
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client"

type RecurringExpense = components["schemas"]["RecurringExpenseOut"]
type RecurringExpenseAmount = components["schemas"]["AmountOut"]
type RecurringExpenseBody = components["schemas"]["FixedIn"] | components["schemas"]["VariableIn"]

// Por ahora los gastos son solo de Personal
const recurringExpensesQuery = queryOptions({
  queryKey: ["recurring-expenses"],
  queryFn: () => apiGet<RecurringExpense[]>("recurring-expenses", PERSONAL),
})

// La clave cuelga de la lista: guardar un cambio actualiza las dos
const recurringExpenseAmountsQuery = (id: string) =>
  queryOptions({
    queryKey: [...recurringExpensesQuery.queryKey, id, "amounts"],
    queryFn: () => apiGet<RecurringExpenseAmount[]>(`recurring-expenses/${id}/amounts`, PERSONAL),
  })

const createRecurringExpense = (body: RecurringExpenseBody) =>
  apiPost<RecurringExpense>("recurring-expenses", body, PERSONAL)

const updateRecurringExpense = (id: string, body: RecurringExpenseBody) =>
  apiPatch<RecurringExpense>(`recurring-expenses/${id}`, body, PERSONAL)

const deleteRecurringExpense = (id: string) => apiDelete(`recurring-expenses/${id}`, PERSONAL)

export {
  createRecurringExpense,
  deleteRecurringExpense,
  recurringExpenseAmountsQuery,
  recurringExpensesQuery,
  updateRecurringExpense,
}
export type { RecurringExpense, RecurringExpenseAmount, RecurringExpenseBody }
