import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  createPaymentMethod,
  deletePaymentMethod,
  type PaymentMethodBody,
  paymentMethodsQuery,
  updatePaymentMethod,
} from "@/features/payment-methods/api/payment-methods"

function usePaymentMethodActions() {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: paymentMethodsQuery.queryKey })

  return {
    create: useMutation({ mutationFn: (body: PaymentMethodBody) => createPaymentMethod(body), onSuccess: refresh }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: PaymentMethodBody }) => updatePaymentMethod(id, body),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => deletePaymentMethod(id), onSuccess: refresh }),
  }
}

export { usePaymentMethodActions }
