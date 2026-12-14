import type { IncomeSourceBody } from "@/features/income/api/income"
import { BONUS_KINDS, IRREGULAR } from "@/features/income/constants"
import type { IncomeValues } from "@/features/income/schemas/income-schema"
import { parseAmount } from "@/lib/money"

function toBody(values: IncomeValues): IncomeSourceBody {
  const common = {
    kind: values.kind,
    name: values.name,
    currency: values.currency,
    frequency: values.frequency,
    starts_on: values.frequency === IRREGULAR ? null : values.starts_on,
    deposit_to_id: values.deposit_to_id === "" ? null : values.deposit_to_id,
    has_bonus: BONUS_KINDS.includes(values.kind) && values.has_bonus,
  }
  // El esquema ya comprobó que el importe es válido
  if (values.amount_kind === "fixed") return { ...common, amount_kind: "fixed", amount_cents: parseAmount(values.amount) ?? 0 }
  return { ...common, amount_kind: "varies", amount_cents: values.amount.trim() === "" ? null : parseAmount(values.amount) }
}

export { toBody }
