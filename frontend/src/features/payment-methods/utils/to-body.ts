import type { PaymentMethodBody } from "@/features/payment-methods/api/payment-methods"
import type { PaymentMethodValues } from "@/features/payment-methods/schemas/payment-method-schema"

const toDay = (value: string) => (value === "" ? null : Number(value))

// Cada tipo manda solo sus campos: el backend rechaza los que no le corresponden
function toBody(values: PaymentMethodValues): PaymentMethodBody {
  const { name, last4 } = values
  switch (values.kind) {
    case "account":
      return { kind: "account", name, last4 }
    case "wallet":
      return { kind: "wallet", name, last4 }
    case "credit_card":
      return { kind: "credit_card", name, last4, closing_day: toDay(values.closing_day), due_day: toDay(values.due_day) }
  }
}

export { toBody }
