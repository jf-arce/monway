import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { PaymentMethodList } from "@/features/payment-methods/components/payment-method-list"
import { DELETE_PAYMENT_METHOD, PAYMENT_METHODS } from "@/features/payment-methods/constants"
import { usePaymentMethodActions } from "@/features/payment-methods/hooks/use-payment-method-actions"

// La lista de medios que usan Medios de pago y el paso 1 de Primeros pasos; `base` es la ruta de cada una
function PaymentMethodsContent({ base }: { base: string }) {
  const methods = useQuery(paymentMethodsQuery)
  const { create, remove } = usePaymentMethodActions()
  const cash = methods.data?.find((method) => method.kind === "cash")

  function toggleCash(enabled: boolean) {
    const onError = () => toast.error(PAYMENT_METHODS.cashFailed)
    if (enabled) create.mutate({ kind: "cash" }, { onError })
    else if (cash) remove.mutate(cash.id, { onError })
  }

  return (
    <PaymentMethodList
      methods={methods.data}
      isPending={methods.isPending}
      isError={methods.isError}
      onRetry={() => void methods.refetch()}
      editPath={(method) => `${base}/${method.id}`}
      onDelete={async (method) => {
        await remove.mutateAsync(method.id)
        toast.success(DELETE_PAYMENT_METHOD.deleted)
      }}
      onToggleCash={toggleCash}
      cashBusy={create.isPending || remove.isPending}
    />
  )
}

export { PaymentMethodsContent }
