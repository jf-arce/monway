import { useQuery } from "@tanstack/react-query"
import { Plus } from "lucide-react"
import { Link, Outlet } from "react-router"
import { toast } from "sonner"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import { PERSONAL, spacePath } from "@/config/paths"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { PaymentMethodList } from "@/features/payment-methods/components/payment-method-list"
import { DELETE_PAYMENT_METHOD, PAYMENT_METHODS } from "@/features/payment-methods/constants"
import { usePaymentMethodActions } from "@/features/payment-methods/hooks/use-payment-method-actions"

// Columna angosta como Hogar: en filas más anchas el nombre queda lejos de su acción
const LAYOUT = "mx-auto flex w-full max-w-3xl flex-col gap-4"

const BASE_PATH = spacePath(PERSONAL, "payment-methods")

function PaymentMethodsPage() {
  const methods = useQuery(paymentMethodsQuery)
  const { create, remove } = usePaymentMethodActions()
  const cash = methods.data?.find((method) => method.kind === "cash")

  function toggleCash(enabled: boolean) {
    const onError = () => toast.error(PAYMENT_METHODS.cashFailed)
    if (enabled) create.mutate({ kind: "cash" }, { onError })
    else if (cash) remove.mutate(cash.id, { onError })
  }

  return (
    <div className={LAYOUT}>
      <PageHeader
        className="mb-4"
        title={PAYMENT_METHODS.title}
        action={
          <Link to={`${BASE_PATH}/new`} className={buttonVariants()}>
            <Plus aria-hidden />
            {PAYMENT_METHODS.add}
          </Link>
        }
      />
      <PaymentMethodList
        methods={methods.data}
        isPending={methods.isPending}
        isError={methods.isError}
        onRetry={() => void methods.refetch()}
        editPath={(method) => `${BASE_PATH}/${method.id}`}
        onDelete={async (method) => {
          await remove.mutateAsync(method.id)
          toast.success(DELETE_PAYMENT_METHOD.deleted)
        }}
        onToggleCash={toggleCash}
        cashBusy={create.isPending || remove.isPending}
      />
      <Outlet />
    </div>
  )
}

export { PaymentMethodsPage }
