import { toast } from "sonner"
import { Overlay } from "@/components/overlay"
import { PERSONAL, spacePath } from "@/config/paths"
import { PaymentMethodForm } from "@/features/payment-methods/components/payment-method-form"
import { PAYMENT_METHOD_FORM } from "@/features/payment-methods/constants"
import { usePaymentMethodActions } from "@/features/payment-methods/hooks/use-payment-method-actions"
import { toBody } from "@/features/payment-methods/utils/to-body"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

function NewPaymentMethodOverlay() {
  const overlay = useRouteOverlay(spacePath(PERSONAL, "payment-methods"))
  const { create } = usePaymentMethodActions()

  return (
    <Overlay {...overlay.props} title={PAYMENT_METHOD_FORM.newTitle}>
      <PaymentMethodForm
        canChooseKind
        onSubmit={async (values) => {
          await create.mutateAsync(toBody(values))
          toast.success(PAYMENT_METHOD_FORM.added)
          overlay.close()
        }}
        onCancel={overlay.close}
      />
    </Overlay>
  )
}

export { NewPaymentMethodOverlay }
