import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import { PERSONAL } from "@/config/paths"
import { apiDelete, apiGet, apiPatch, apiPost, apiPostForm } from "@/lib/api-client"

type RecurringExpense = components["schemas"]["RecurringExpenseOut"]
type RecurringExpenseAmount = components["schemas"]["AmountOut"]
type RecurringSummary = components["schemas"]["RecurringSummaryOut"]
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

// También cuelga de la lista: pagar o editar cambia lo que falta en el mes
const recurringSummaryQuery = queryOptions({
  queryKey: [...recurringExpensesQuery.queryKey, "summary"],
  queryFn: () => apiGet<RecurringSummary>("recurring-expenses/summary", PERSONAL),
})

const createRecurringExpense = (body: RecurringExpenseBody) =>
  apiPost<RecurringExpense>("recurring-expenses", body, PERSONAL)

const updateRecurringExpense = (id: string, body: RecurringExpenseBody) =>
  apiPatch<RecurringExpense>(`recurring-expenses/${id}`, body, PERSONAL)

function uploadRecurringImage(id: string, image: Blob) {
  const body = new FormData()
  body.append("image", image, "image")
  return apiPostForm<RecurringExpense>(`recurring-expenses/${id}/image`, body, PERSONAL)
}

const deleteRecurringImage = (id: string) => apiDelete(`recurring-expenses/${id}/image`, PERSONAL)

const deleteRecurringExpense = (id: string) => apiDelete(`recurring-expenses/${id}`, PERSONAL)

export {
  createRecurringExpense,
  deleteRecurringExpense,
  deleteRecurringImage,
  recurringExpenseAmountsQuery,
  recurringExpensesQuery,
  recurringSummaryQuery,
  updateRecurringExpense,
  uploadRecurringImage,
}
export type { RecurringExpense, RecurringExpenseAmount, RecurringExpenseBody, RecurringSummary }
