import { z } from "zod"
import { INCOME_FORM, INCOME_NAME_MAX_LENGTH, IRREGULAR, KINDS } from "@/features/income/constants"
import { FREQUENCIES } from "@/lib/frequency"
import { parseAmount } from "@/lib/money"

// Los campos van como texto porque así los escribe la persona; `toBody` los convierte
const incomeSchema = z
  .object({
    kind: z.enum(KINDS),
    name: z.string().trim().max(INCOME_NAME_MAX_LENGTH, INCOME_FORM.nameTooLong),
    amount_kind: z.enum(["fixed", "varies"]),
    amount: z.string(),
    currency: z.enum(["ARS", "USD"]),
    frequency: z.enum([...FREQUENCIES, IRREGULAR]),
    starts_on: z.string(),
    // Vacío si no eligió dónde entra
    deposit_to_id: z.string(),
    has_bonus: z.boolean(),
  })
  .superRefine((values, context) => {
    const cents = parseAmount(values.amount)
    const needsAmount = values.amount_kind === "fixed"
    // En "Variable" el promedio es opcional, pero si está escrito tiene que ser válido
    if ((needsAmount || values.amount.trim() !== "") && (cents === null || cents <= 0)) {
      context.addIssue({ code: "custom", path: ["amount"], message: INCOME_FORM.amountInvalid })
    }
    if (values.frequency !== IRREGULAR && values.starts_on === "") {
      context.addIssue({ code: "custom", path: ["starts_on"], message: INCOME_FORM.startsOnRequired })
    }
  })

type IncomeValues = z.output<typeof incomeSchema>

export { incomeSchema }
export type { IncomeValues }
