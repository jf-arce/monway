import { useQuery } from "@tanstack/react-query"
import { PageHeader } from "@/components/page-header"
import { PERSONAL, spacePath } from "@/config/paths"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { PaymentMethodList } from "@/features/payment-methods/components/payment-method-list"
import { PAYMENT_METHODS } from "@/features/payment-methods/constants"

// Columna angosta como Hogar: en filas más anchas el nombre queda lejos de su acción
const LAYOUT = "mx-auto flex w-full max-w-3xl flex-col gap-4"

const BASE_PATH = spacePath(PERSONAL, "payment-methods")

function PaymentMethodsPage() {
  const methods = useQuery(paymentMethodsQuery)

  return (
    <div className={LAYOUT}>
      <PageHeader className="mb-4" title={PAYMENT_METHODS.title} />
      <PaymentMethodList
        methods={methods.data}
        isPending={methods.isPending}
        isError={methods.isError}
        onRetry={() => void methods.refetch()}
        editPath={(method) => `${BASE_PATH}/${method.id}`}
        onToggleCash={() => undefined}
        cashBusy
      />
    </div>
  )
}

export { PaymentMethodsPage }
