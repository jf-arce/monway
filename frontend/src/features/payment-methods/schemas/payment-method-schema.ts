import { z } from "zod"
import {
  CREATABLE_KINDS,
  FULL_NUMBER_DIGITS,
  LAST4_LENGTH,
  MONTH_DAY_MAX,
  PAYMENT_METHOD_FORM,
  PAYMENT_METHOD_NAME_MAX_LENGTH,
} from "@/features/payment-methods/constants"
import { OTHER_PROVIDER } from "@/features/payment-methods/providers"

const hasFullNumber = (value: string) => value.replace(/\D/g, "").length >= FULL_NUMBER_DIGITS

const day = z
  .string()
  .regex(/^\d{0,2}$/, PAYMENT_METHOD_FORM.dayInvalid)
  .refine((value) => value === "" || (Number(value) >= 1 && Number(value) <= MONTH_DAY_MAX), PAYMENT_METHOD_FORM.dayInvalid)

// Los campos van como texto porque así los escribe la persona; `toBody` los convierte
const paymentMethodSchema = z
  .object({
    kind: z.enum(CREATABLE_KINDS),
    // Vacío si todavía no eligió, `other` si escribe el nombre a mano, o el valor de la lista
    provider: z.string(),
    // Banco de una cuenta o emisor de una tarjeta; vacío si no lo eligió
    bank: z.string(),
    name: z
      .string()
      .trim()
      .max(PAYMENT_METHOD_NAME_MAX_LENGTH, PAYMENT_METHOD_FORM.nameTooLong)
      .refine((name) => !hasFullNumber(name), PAYMENT_METHOD_FORM.nameFullNumber),
    last4: z.string().regex(new RegExp(`^(?:\\d{${LAST4_LENGTH}})?$`), PAYMENT_METHOD_FORM.last4Invalid),
    closing_day: day,
    due_day: day,
  })
  .superRefine((values, context) => {
    const picksFromList = values.kind !== "account"
    if (picksFromList && values.provider === "") {
      context.addIssue({ code: "custom", path: ["provider"], message: PAYMENT_METHOD_FORM.providerRequired })
    }
    // Las cuentas y las tarjetas llevan siempre un nombre (sugerido por el banco y la marca); las billeteras, solo con "Otra"
    const needsName = values.kind !== "wallet" || values.provider === OTHER_PROVIDER
    if (needsName && values.name === "") {
      context.addIssue({ code: "custom", path: ["name"], message: PAYMENT_METHOD_FORM.nameRequired })
    }
  })

type PaymentMethodValues = z.output<typeof paymentMethodSchema>

export { paymentMethodSchema }
export type { PaymentMethodValues }
