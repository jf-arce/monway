import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import { PERSONAL } from "@/config/paths"
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client"

type RecurringExpense = components["schemas"]["RecurringExpenseOut"]
type RecurringExpenseBody = components["schemas"]["FixedIn"] | components["schemas"]["VariableIn"]
type Frequency = components["schemas"]["Frequency"]

// Por ahora los gastos son solo de Personal
const recurringExpensesQuery = queryOptions({
  queryKey: ["recurring-expenses"],
  queryFn: () => apiGet<RecurringExpense[]>("recurring-expenses", PERSONAL),
})

const createRecurringExpense = (body: RecurringExpenseBody) =>
  apiPost<RecurringExpense>("recurring-expenses", body, PERSONAL)

const updateRecurringExpense = (id: string, body: RecurringExpenseBody) =>
  apiPatch<RecurringExpense>(`recurring-expenses/${id}`, body, PERSONAL)

const deleteRecurringExpense = (id: string) => apiDelete(`recurring-expenses/${id}`, PERSONAL)

export { createRecurringExpense, deleteRecurringExpense, recurringExpensesQuery, updateRecurringExpense }
export type { Frequency, RecurringExpense, RecurringExpenseBody }
