import type { RecurringExpenseBody } from "@/features/recurring-expenses/api/recurring-expenses"
import type { ExpenseValues } from "@/features/recurring-expenses/schemas/expense-schema"
import { parseAmount } from "@/lib/money"

function toBody(values: ExpenseValues): RecurringExpenseBody {
  const common = {
    name: values.name,
    category_id: values.category_id,
    currency: values.currency,
    frequency: values.frequency,
    starts_on: values.starts_on,
    payment_method_id: values.payment_method_id === "" ? null : values.payment_method_id,
    is_auto_debit: values.is_auto_debit,
  }
  if (values.amount_kind === "variable") return { ...common, amount_kind: "variable" }
  // El esquema ya comprobó que el importe es válido
  return { ...common, amount_kind: "fixed", amount_cents: parseAmount(values.amount) ?? 0 }
}

export { toBody }
