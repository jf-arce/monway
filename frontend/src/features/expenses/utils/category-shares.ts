import type { MonthExpense } from "@/features/expenses/api/expenses"

// Sin categoría es lo que junta las que no entran, y `rest` dice cuáles son
type Share = { categoryId: string | null; cents: number; percent: number; rest?: Share[] }

// Cuánto se fue en cada categoría, de mayor a menor; lo que no entra en `limit` se junta en una sola
function categoryShares(expenses: readonly MonthExpense[], limit: number): Share[] {
  const totals = new Map<string, number>()
  for (const expense of expenses) {
    totals.set(expense.category_id, (totals.get(expense.category_id) ?? 0) + expense.month_ars_cents)
  }
  const all = [...totals].toSorted((a, b) => b[1] - a[1])
  const total = all.reduce((sum, [, cents]) => sum + cents, 0)
  if (total === 0) return []
  const share = (categoryId: string | null, cents: number): Share => ({
    categoryId,
    cents,
    percent: Math.round((cents / total) * 100),
  })
  const top = all.slice(0, limit).map(([id, cents]) => share(id, cents))
  const rest = all.slice(limit).map(([id, cents]) => share(id, cents))
  const cents = rest.reduce((sum, item) => sum + item.cents, 0)
  return cents > 0 ? [...top, { ...share(null, cents), rest }] : top
}

export { categoryShares }
export type { Share }
