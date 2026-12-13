import type { PaymentMethodBody } from "@/features/payment-methods/api/payment-methods"
import { BANKS, CARD_BRANDS, WALLET_PROVIDERS } from "@/features/payment-methods/providers"
import type { PaymentMethodValues } from "@/features/payment-methods/schemas/payment-method-schema"

const toDay = (value: string) => (value === "" ? null : Number(value))

// Cada tipo manda solo sus campos: el backend rechaza los que no le corresponden.
// Una billetera con opción de la lista toma su nombre; con "Otra" el proveedor va vacío.
// Cuentas y tarjetas conservan el nombre escrito o sugerido
function toBody(values: PaymentMethodValues): PaymentMethodBody {
  const { last4 } = values
  const bank = BANKS.find((option) => option.value === values.bank)?.value ?? ""
  switch (values.kind) {
    case "account":
      return { kind: "account", name: values.name, bank, last4 }
    case "wallet": {
      const provider = WALLET_PROVIDERS.find((option) => option.value === values.provider)
      return { kind: "wallet", name: provider?.label ?? values.name, provider: provider?.value ?? "", last4 }
    }
    case "credit_card": {
      const brand = CARD_BRANDS.find((option) => option.value === values.provider)
      return {
        kind: "credit_card",
        name: values.name,
        provider: brand?.value ?? "",
        bank,
        last4,
        closing_day: toDay(values.closing_day),
        due_day: toDay(values.due_day),
      }
    }
  }
}

export { toBody }
