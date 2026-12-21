import type { ExpenseBody } from "@/features/expenses/api/expenses"
import type { ExpenseValues } from "@/features/expenses/schemas/expense-schema"
import { parseAmount } from "@/lib/money"

function toBody(values: ExpenseValues): ExpenseBody {
  const installments = Number(values.installments)
  const common = {
    // El esquema ya comprobó que el importe es válido
    amount_cents: parseAmount(values.amount) ?? 0,
    category_id: values.category_id,
    spent_on: values.spent_on,
    payment_method_id: values.payment_method_id || null,
    installments: installments > 1 ? installments : null,
    paid_by_id: values.paid_by_id || null,
    note: values.note,
    is_one_off: values.is_one_off,
  }
  if (values.currency === "ARS") return { ...common, currency: "ARS" }
  return { ...common, currency: "USD", fx_rate: (parseAmount(values.fx_rate) ?? 0) / 100, fx_source: values.fx_source }
}

export { toBody }
