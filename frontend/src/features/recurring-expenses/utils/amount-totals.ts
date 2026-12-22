import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { formatAmount } from "@/lib/money"

// Los pesos adelante y los dólares aparte, porque no se suman. Si solo hay dólares, son la cifra principal
function amountsLabel(ars: number, usd: number) {
  if (ars === 0 && usd > 0) return formatAmount(usd, "USD")
  return usd > 0 ? `${formatAmount(ars)} y ${formatAmount(usd, "USD")}` : formatAmount(ars)
}

// Lo que suman los gastos que tienen monto
function totalOf(expenses: readonly RecurringExpense[]) {
  let ars = 0
  let usd = 0
  for (const { amount_cents: cents, currency } of expenses) {
    if (cents === null) continue
    if (currency === "USD") usd += cents
    else ars += cents
  }
  return amountsLabel(ars, usd)
}

export { amountsLabel, totalOf }
