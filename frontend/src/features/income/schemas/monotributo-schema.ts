import { z } from "zod"
import { MONOTRIBUTO_CATEGORIES, MONOTRIBUTO_FORM } from "@/features/income/constants"
import { parseAmount } from "@/lib/money"

const monotributoSchema = z
  .object({
    // Entra como texto (vacío si no eligió) y sale como categoría válida
    category: z.string().pipe(z.enum(MONOTRIBUTO_CATEGORIES, MONOTRIBUTO_FORM.categoryRequired)),
    fee: z.string(),
    // Un día del mes como texto, o vacío si no se eligió
    fee_due_day: z.string(),
    add_fee_to_expenses: z.boolean(),
  })
  .superRefine((values, context) => {
    const cents = parseAmount(values.fee)
    const hasFee = values.fee.trim() !== ""
    if (hasFee && (cents === null || cents <= 0)) {
      context.addIssue({ code: "custom", path: ["fee"], message: MONOTRIBUTO_FORM.feeInvalid })
    }
    if (values.add_fee_to_expenses && (!hasFee || values.fee_due_day === "")) {
      context.addIssue({ code: "custom", path: ["add_fee_to_expenses"], message: MONOTRIBUTO_FORM.addToExpensesRequired })
    }
  })

type MonotributoValues = z.output<typeof monotributoSchema>

export { monotributoSchema }
export type { MonotributoValues }
