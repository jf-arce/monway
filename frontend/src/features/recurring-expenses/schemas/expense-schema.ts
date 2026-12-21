import { z } from "zod"
import { EXPENSE_FORM, EXPENSE_NAME_MAX_LENGTH } from "@/features/recurring-expenses/constants"
import { FREQUENCIES } from "@/lib/frequency"
import { parseAmount } from "@/lib/money"

// Los campos van como texto porque así los escribe la persona; `toBody` los convierte
const expenseSchema = z
  .object({
    name: z.string().trim().min(1, EXPENSE_FORM.nameRequired).max(EXPENSE_NAME_MAX_LENGTH, EXPENSE_FORM.nameTooLong),
    category_id: z.string().min(1, EXPENSE_FORM.categoryRequired),
    amount_kind: z.enum(["fixed", "variable"]),
    amount: z.string(),
    currency: z.enum(["ARS", "USD"]),
    frequency: z.enum(FREQUENCIES),
    starts_on: z.string().min(1, EXPENSE_FORM.startsOnRequired),
    // Vacío si no tiene medio
    payment_method_id: z.string(),
    is_auto_debit: z.boolean(),
    // Solo en el alta, si el próximo pago es hoy
    already_paid: z.boolean(),
  })
  .superRefine((values, context) => {
    // En un variable es el último monto y puede quedar vacío, salvo que ya lo haya pagado
    if (values.amount_kind === "variable" && !values.already_paid && values.amount.trim() === "") return
    const cents = parseAmount(values.amount)
    if (cents === null || cents <= 0) {
      context.addIssue({ code: "custom", path: ["amount"], message: EXPENSE_FORM.amountInvalid })
    }
  })

type ExpenseValues = z.output<typeof expenseSchema>

export { expenseSchema }
export type { ExpenseValues }
