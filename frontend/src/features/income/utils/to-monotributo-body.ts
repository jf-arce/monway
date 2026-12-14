import type { MonotributoBody } from "@/features/income/api/tax-profile"
import type { MonotributoValues } from "@/features/income/schemas/monotributo-schema"
import { parseAmount } from "@/lib/money"

function toMonotributoBody(values: MonotributoValues): MonotributoBody {
  return {
    status: "monotributo",
    category: values.category,
    fee_cents: values.fee.trim() === "" ? null : parseAmount(values.fee),
    fee_due_day: values.fee_due_day === "" ? null : Number(values.fee_due_day),
    add_fee_to_expenses: values.add_fee_to_expenses,
  }
}

export { toMonotributoBody }
