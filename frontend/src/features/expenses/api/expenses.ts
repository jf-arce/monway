import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import { PERSONAL, type Space } from "@/config/paths"
import { apiDelete, apiGet, apiPatch, apiPost, apiPostVoid } from "@/lib/api-client"

type Expense = components["schemas"]["ExpenseOut"]
type MonthExpense = components["schemas"]["MonthExpenseOut"]
type ExpenseMonth = components["schemas"]["MonthOut"]
type ExpenseBody = components["schemas"]["ArsExpenseIn"] | components["schemas"]["UsdExpenseIn"]
type RecurringPaymentBody = components["schemas"]["ArsPaymentIn"] | components["schemas"]["UsdPaymentIn"]
type FxRate = components["schemas"]["FxRateOut"]
type FxSource = components["schemas"]["FxSource"]

const EXPENSES_KEY = "expenses"

const expenseMonthQuery = (space: Space, month: string) =>
  queryOptions({
    queryKey: [EXPENSES_KEY, space, "month", month],
    queryFn: () => apiGet<ExpenseMonth>(`expenses?${new URLSearchParams({ month })}`, space),
  })

const expenseQuery = (space: Space, id: string) =>
  queryOptions({
    queryKey: [EXPENSES_KEY, space, "detail", id],
    queryFn: () => apiGet<Expense>(`expenses/${id}`, space),
  })

// La última cotización de cada fuente hasta ese día
const fxRatesQuery = (on: string) =>
  queryOptions({
    queryKey: ["fx-rates", on],
    queryFn: () => apiGet<FxRate[]>(`fx-rates?${new URLSearchParams({ on })}`),
  })

const createExpense = (space: Space, body: ExpenseBody) => apiPost<Expense>("expenses", body, space)

// Crea el gasto y da por pagado ese vencimiento
const payRecurringExpense = (id: string, body: RecurringPaymentBody) =>
  apiPost<Expense>(`recurring-expenses/${id}/payments`, body, PERSONAL)

const updateExpense = (space: Space, id: string, body: ExpenseBody) => apiPatch<Expense>(`expenses/${id}`, body, space)

const deleteExpense = (space: Space, id: string) => apiDelete(`expenses/${id}`, space)

const moveExpense = (id: string, householdId: string) =>
  apiPostVoid(`expenses/${id}/move`, { household_id: householdId }, PERSONAL)

export {
  createExpense,
  deleteExpense,
  EXPENSES_KEY,
  expenseMonthQuery,
  expenseQuery,
  fxRatesQuery,
  moveExpense,
  payRecurringExpense,
  updateExpense,
}
export type { Expense, ExpenseBody, ExpenseMonth, FxRate, FxSource, MonthExpense, RecurringPaymentBody }
