import type { MonthExpense } from "@/features/expenses/api/expenses"
import { EXPENSE_LIST, EXPENSE_TABLE, FX_SOURCE_LABELS } from "@/features/expenses/constants"
import { longDay } from "@/features/expenses/utils/months"
import { rateToText } from "@/features/expenses/utils/rates"
import { formatAmount, SYMBOLS } from "@/lib/money"

// Lo que un gasto aclara además de su concepto: cuotas, quién pagó y la cotización
function expenseExtras(expense: MonthExpense) {
  const { installment, installments, fx_rate: rate, fx_source: source } = expense
  const extra = [
    installment !== null && installments !== null && EXPENSE_LIST.installment(installment, installments),
    installment !== null && EXPENSE_TABLE.total(formatAmount(expense.amount_cents, expense.currency)),
    // En su grupo no hay día, así que la fila dice cuándo se compró
    (installment ?? 1) > 1 && EXPENSE_TABLE.bought(longDay(expense.spent_on)),
    expense.paid_by && EXPENSE_LIST.paidBy(expense.paid_by.name),
  ].filter((text) => typeof text === "string")
  const fx =
    rate !== null && source !== null
      ? EXPENSE_TABLE.fxRate(`${SYMBOLS.ARS} ${rateToText(rate)}`, FX_SOURCE_LABELS[source])
      : null
  return { extra, fx }
}

export { expenseExtras }
