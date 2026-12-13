import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import { PERSONAL } from "@/config/paths"
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client"

type PaymentMethod = components["schemas"]["PaymentMethodOut"]
type PaymentMethodBody =
  | components["schemas"]["AccountIn"]
  | components["schemas"]["WalletIn"]
  | components["schemas"]["CreditCardIn"]
  | components["schemas"]["CashIn"]

// Los medios de pago son solo de Personal
const paymentMethodsQuery = queryOptions({
  queryKey: ["payment-methods"],
  queryFn: () => apiGet<PaymentMethod[]>("payment-methods", PERSONAL),
})

const createPaymentMethod = (body: PaymentMethodBody) => apiPost<PaymentMethod>("payment-methods", body, PERSONAL)

const updatePaymentMethod = (id: string, body: PaymentMethodBody) =>
  apiPatch<PaymentMethod>(`payment-methods/${id}`, body, PERSONAL)

const deletePaymentMethod = (id: string) => apiDelete(`payment-methods/${id}`, PERSONAL)

export { createPaymentMethod, deletePaymentMethod, paymentMethodsQuery, updatePaymentMethod }
export type { PaymentMethod, PaymentMethodBody }
