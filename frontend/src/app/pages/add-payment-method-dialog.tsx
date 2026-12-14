import { toast } from "sonner"
import { Overlay } from "@/components/overlay"
import { PaymentMethodForm } from "@/features/payment-methods/components/payment-method-form"
import { PAYMENT_METHOD_FORM } from "@/features/payment-methods/constants"
import { usePaymentMethodActions } from "@/features/payment-methods/hooks/use-payment-method-actions"
import { toBody } from "@/features/payment-methods/utils/to-body"
import type { AddMethodSlot } from "@/features/recurring-expenses/components/expense-form"

// Alta de un medio de pago encima de otro diálogo: es estado local y no una ruta, porque navegar perdería lo escrito debajo
function AddPaymentMethodDialog({ open, onOpenChange, onCreated }: AddMethodSlot) {
  const { create } = usePaymentMethodActions()

  return (
    <Overlay open={open} onOpenChange={onOpenChange} title={PAYMENT_METHOD_FORM.newTitle}>
      <PaymentMethodForm
        canChooseKind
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
