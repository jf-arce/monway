import type { PaymentMethod } from "@/features/payment-methods/api/payment-methods"
import { PAYMENT_METHODS } from "@/features/payment-methods/constants"

function describeMethod(method: PaymentMethod) {
  const parts = [
    method.last4 && PAYMENT_METHODS.last4(method.last4),
    method.closing_day !== null && PAYMENT_METHODS.closingDay(method.closing_day),
    method.due_day !== null && PAYMENT_METHODS.dueDay(method.due_day),
  ]
  return parts.filter(Boolean).join(" · ")
}

export { describeMethod }
