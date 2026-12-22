import type { MonthExpense } from "@/features/expenses/api/expenses"
import { normalizeText } from "@/lib/normalize-text"

type ExpenseKind = "daily" | "recurring"

type ExpenseFilter = { query: string; categories: string[]; methods: string[]; kinds: string[] }

const NO_FILTER: ExpenseFilter = { query: "", categories: [], methods: [], kinds: [] }

const kindOf = (expense: MonthExpense): ExpenseKind => (expense.is_recurring_payment ? "recurring" : "daily")

const isFiltering = ({ query, categories, methods, kinds }: ExpenseFilter) =>
  query.trim() !== "" || categories.length > 0 || methods.length > 0 || kinds.length > 0

// Busca en la nota, la categoría, el medio y quién pagó, con las palabras en cualquier orden
function filterExpenses(
  expenses: readonly MonthExpense[],
  { query, categories, methods, kinds }: ExpenseFilter,
  categoryNames: ReadonlyMap<string, string>,
) {
  const words = normalizeText(query).split(/\s+/).filter(Boolean)

  return expenses.filter((expense) => {
    if (kinds.length > 0 && !kinds.includes(kindOf(expense))) return false
    if (categories.length > 0 && !categories.includes(expense.category_id)) return false
    if (methods.length > 0 && !(expense.payment_method && methods.includes(expense.payment_method.id))) return false
    const text = normalizeText(
      [expense.note, categoryNames.get(expense.category_id), expense.payment_method?.name, expense.paid_by?.name].join(" "),
    )
    return words.every((word) => text.includes(word))
  })
}

export { filterExpenses, isFiltering, NO_FILTER }
export type { ExpenseFilter }
