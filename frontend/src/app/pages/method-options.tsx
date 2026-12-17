import type { MethodOption } from "@/components/payment-method-select"
import type { PaymentMethod } from "@/features/payment-methods/api/payment-methods"
import { MethodIcon } from "@/features/payment-methods/components/method-icon"

// Los formularios de gastos e ingresos no importan de medios de pago: el ícono les llega armado
function toMethodOptions(methods: readonly PaymentMethod[]): MethodOption[] {
  return methods.map((method) => ({
    id: method.id,
    name: method.name,
    kind: method.kind,
    icon: <MethodIcon method={method} size="sm" />,
  }))
}

export { toMethodOptions }
