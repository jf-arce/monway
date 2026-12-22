import type { MonthExpense } from "@/features/expenses/api/expenses"
import { normalizeText } from "@/lib/normalize-text"

const MIN_REPEATS = 2

// Los gastos que más se cargan, para volver a cargarlos con un toque. Devuelve el más reciente de cada uno
function frequentExpenses(expenses: readonly MonthExpense[], limit: number) {
  const groups = new Map<string, { latest: MonthExpense; count: number }>()
  for (const expense of expenses) {
    if (expense.is_recurring_payment || (expense.installment ?? 1) > 1 || !expense.is_mine) continue
    const key = [normalizeText(expense.note), expense.category_id, expense.payment_method?.id ?? ""].join("|")
    const group = groups.get(key)
    if (!group) groups.set(key, { latest: expense, count: 1 })
    else {
      group.count += 1
      if (expense.spent_on > group.latest.spent_on) group.latest = expense
    }
  }
  return [...groups.values()]
    .filter((group) => group.count >= MIN_REPEATS)
    .toSorted((a, b) => b.count - a.count || b.latest.spent_on.localeCompare(a.latest.spent_on))
    .slice(0, limit)
    .map((group) => group.latest)
}

export { frequentExpenses }
