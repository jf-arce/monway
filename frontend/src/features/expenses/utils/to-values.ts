import type { Expense } from "@/features/expenses/api/expenses"
import type { ExpenseValues } from "@/features/expenses/schemas/expense-schema"
import { isoDay } from "@/features/expenses/utils/months"
import { amountToText } from "@/lib/money"

// Un gasto nuevo a partir de otro: de hoy y en un solo pago. Repetir deja el monto para escribirlo
function copyValues(expense: Expense, keepAmount: boolean): Partial<ExpenseValues> {
  return {
    amount: keepAmount ? amountToText(expense.amount_cents) : "",
    currency: expense.currency,
    category_id: expense.category_id,
    spent_on: isoDay(new Date()),
    // El medio es de quien cargó el gasto: el de otra persona no se copia
    payment_method_id: expense.is_mine ? (expense.payment_method?.id ?? "") : "",
    note: expense.note,
  }
}

export { copyValues }
