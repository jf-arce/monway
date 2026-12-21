import { z } from "zod"
import { EXPENSE_FORM, EXPENSE_NOTE_MAX_LENGTH, MAX_INSTALLMENTS } from "@/features/expenses/constants"
import { parseAmount } from "@/lib/money"

// Un número seguido de 13 dígitos o más puede ser el de una tarjeta. El backend aplica la misma regla
const FULL_NUMBER = /\d(?:[ -]?\d){12,}/

const isPositiveAmount = (text: string) => (parseAmount(text) ?? 0) > 0

// Los campos van como texto porque así los escribe la persona; `toBody` los convierte
const expenseSchema = z
  .object({
    amount: z.string().refine(isPositiveAmount, EXPENSE_FORM.amountInvalid),
    currency: z.enum(["ARS", "USD"]),
    // Solo cuentan en dólares
    fx_rate: z.string(),
    fx_source: z.enum(["oficial", "tarjeta", "manual"]),
    category_id: z.string().min(1, EXPENSE_FORM.categoryRequired),
    spent_on: z.string().min(1),
    // Vacío si no tiene medio
    payment_method_id: z.string(),
    installments: z.string().refine((text) => {
      const count = Number(text)
      return Number.isInteger(count) && count >= 1 && count <= MAX_INSTALLMENTS
    }, EXPENSE_FORM.installmentsInvalid),
    // Vacío en Personal
    paid_by_id: z.string(),
    note: z
      .string()
      .trim()
      .max(EXPENSE_NOTE_MAX_LENGTH, EXPENSE_FORM.noteTooLong)
      .refine((text) => !FULL_NUMBER.test(text), EXPENSE_FORM.noteFullNumber),
    is_one_off: z.boolean(),
  })
  .superRefine((values, context) => {
    if (values.currency === "USD" && !isPositiveAmount(values.fx_rate)) {
      context.addIssue({ code: "custom", path: ["fx_rate"], message: EXPENSE_FORM.fxRateInvalid })
    }
  })

type ExpenseValues = z.output<typeof expenseSchema>

export { expenseSchema, FULL_NUMBER }
export type { ExpenseValues }
