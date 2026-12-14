import type { ComponentProps } from "react"
import { toast } from "sonner"
import { Overlay } from "@/components/overlay"
import type { AddMethodSlot } from "@/components/payment-method-select"
import { PaymentMethodForm } from "@/features/payment-methods/components/payment-method-form"
import { PAYMENT_METHOD_FORM } from "@/features/payment-methods/constants"
import { usePaymentMethodActions } from "@/features/payment-methods/hooks/use-payment-method-actions"
import { toBody } from "@/features/payment-methods/utils/to-body"

// Alta de un medio de pago encima de otro diálogo: es estado local y no una ruta, porque navegar perdería lo escrito debajo
type AddPaymentMethodDialogProps = AddMethodSlot & {
  // Si hay que excluir tipos, como la tarjeta de crédito, que no recibe ingresos
  kinds?: ComponentProps<typeof PaymentMethodForm>["kinds"]
}

function AddPaymentMethodDialog({ open, onOpenChange, onCreated, kinds }: AddPaymentMethodDialogProps) {
  const { create } = usePaymentMethodActions()

  return (
    <Overlay open={open} onOpenChange={onOpenChange} title={PAYMENT_METHOD_FORM.newTitle}>
      <PaymentMethodForm
        canChooseKind
        kinds={kinds}
        onSubmit={async (values) => {
          const method = await create.mutateAsync(toBody(values))
          toast.success(PAYMENT_METHOD_FORM.added)
          onCreated(method.id)
        }}
        onCancel={() => onOpenChange(false)}
      />
    </Overlay>
  )
}

export { AddPaymentMethodDialog }
