import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Navigate, useParams } from "react-router"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Overlay } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { PERSONAL, spacePath } from "@/config/paths"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { PaymentMethodForm } from "@/features/payment-methods/components/payment-method-form"
import { DELETE_PAYMENT_METHOD, PAYMENT_METHOD_FORM, CREATABLE_KINDS } from "@/features/payment-methods/constants"
import { usePaymentMethodActions } from "@/features/payment-methods/hooks/use-payment-method-actions"
import { OTHER_PROVIDER } from "@/features/payment-methods/providers"
import { deleteError } from "@/features/payment-methods/utils/delete-error"
import { toBody } from "@/features/payment-methods/utils/to-body"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

const BACK = spacePath(PERSONAL, "payment-methods")

function EditPaymentMethodOverlay() {
  const { methodId } = useParams()
  const overlay = useRouteOverlay(BACK)
  const { data, isPending } = useQuery(paymentMethodsQuery)
  const { update, remove } = usePaymentMethodActions()
  const [confirming, setConfirming] = useState(false)

  if (isPending) return null
  const method = data?.find((candidate) => candidate.id === methodId)
  const kind = CREATABLE_KINDS.find((candidate) => candidate === method?.kind)
  // El efectivo no tiene nada para editar: se prende y apaga desde la lista
  if (!method || !kind) return <Navigate to={BACK} replace />

  return (
    <Overlay {...overlay.props} title={PAYMENT_METHOD_FORM.editTitle}>
      <PaymentMethodForm
        initialValues={{
          kind,
          // Sin proveedor, una billetera o tarjeta es "Otra": el nombre lo escribió la persona
          provider: method.provider || (kind === "account" ? "" : OTHER_PROVIDER),
          bank: method.bank,
          name: method.name,
          last4: method.last4,
          closing_day: method.closing_day?.toString() ?? "",
          due_day: method.due_day?.toString() ?? "",
        }}
        submitLabel={PAYMENT_METHOD_FORM.submitEdit}
        onSubmit={async (values) => {
          await update.mutateAsync({ id: method.id, body: toBody(values) })
          toast.success(PAYMENT_METHOD_FORM.saved)
          overlay.close()
        }}
        onCancel={overlay.close}
        extraAction={
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className="text-destructive hover:text-destructive lg:mr-auto"
            onClick={() => setConfirming(true)}
          >
            {DELETE_PAYMENT_METHOD.action}
          </Button>
        }
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={DELETE_PAYMENT_METHOD.title}
        description={DELETE_PAYMENT_METHOD.description(method.name)}
        confirmLabel={DELETE_PAYMENT_METHOD.confirm}
        cancelLabel={DELETE_PAYMENT_METHOD.cancel}
        onConfirm={async () => {
          await remove.mutateAsync(method.id)
          toast.success(DELETE_PAYMENT_METHOD.deleted)
          overlay.close()
        }}
        errorMessage={deleteError}
      />
    </Overlay>
  )
}

export { EditPaymentMethodOverlay }
