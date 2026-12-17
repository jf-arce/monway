import { useSearchParams } from "react-router"
import { toast } from "sonner"
import { Overlay } from "@/components/overlay"
import { PERSONAL, spacePath } from "@/config/paths"
import { PaymentMethodForm } from "@/features/payment-methods/components/payment-method-form"
import { CREATABLE_KINDS, PAYMENT_METHOD_FORM } from "@/features/payment-methods/constants"
import { usePaymentMethodActions } from "@/features/payment-methods/hooks/use-payment-method-actions"
import { toBody } from "@/features/payment-methods/utils/to-body"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

const DEFAULT_BASE = spacePath(PERSONAL, "payment-methods")

// `base` es la pantalla debajo del diálogo: Medios de pago o el paso 1 de Primeros pasos
function NewPaymentMethodOverlay({ base = DEFAULT_BASE }: { base?: string }) {
  const overlay = useRouteOverlay(base)
  const { create } = usePaymentMethodActions()
  const [params] = useSearchParams()
  // Las cards del paso 1 abren el alta con el tipo ya elegido
  const kind = CREATABLE_KINDS.find((candidate) => candidate === params.get("kind"))

  return (
    <Overlay {...overlay.props} title={PAYMENT_METHOD_FORM.newTitle}>
      <PaymentMethodForm
        canChooseKind
        initialValues={kind && { kind, provider: "", bank: "", name: "", last4: "", closing_day: "", due_day: "" }}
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
