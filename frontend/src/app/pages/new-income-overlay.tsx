import { useQuery } from "@tanstack/react-query"
import { useSearchParams } from "react-router"
import { toast } from "sonner"
import { AddPaymentMethodDialog } from "@/app/pages/add-payment-method-dialog"
import { toMethodOptions } from "@/app/pages/method-options"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { Overlay } from "@/components/overlay"
import { IncomeForm } from "@/features/income/components/income-form"
import { KindPicker } from "@/features/income/components/kind-picker"
import { INCOME_FORM, KIND_LABELS, KINDS } from "@/features/income/constants"
import { INCOME_PATH, newIncomePath } from "@/features/income/utils/paths"
import { useIncomeActions } from "@/features/income/hooks/use-income-actions"
import { toBody } from "@/features/income/utils/to-body"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

function NewIncomeOverlay({ base = INCOME_PATH }: { base?: string }) {
  const overlay = useRouteOverlay(base)
  const [params] = useSearchParams()
  const methods = useQuery(paymentMethodsQuery)
  const { create } = useIncomeActions()
  const kind = KINDS.find((candidate) => candidate === params.get("kind"))

  // Sin tipo elegido todavía se muestra la lista de tipos: no hace falta nada más
  if (!kind) {
    return (
      <Overlay {...overlay.props} title={INCOME_FORM.newTitle} description={INCOME_FORM.pickKind}>
        <KindPicker pathFor={(candidate) => newIncomePath(candidate, base)} />
      </Overlay>
    )
  }

  if (methods.isError && !methods.data) {
    return (
      <ExpenseLoadError
        title={INCOME_FORM.newTitle}
        overlay={overlay}
        message={INCOME_FORM.loadFailed}
        onRetry={() => void methods.refetch()}
      />
    )
  }
  if (!methods.data) return null

  return (
    <Overlay {...overlay.props} title={INCOME_FORM.newTitle} description={KIND_LABELS[kind]}>
      <IncomeForm
        kind={kind}
        methods={toMethodOptions(methods.data)}
        renderAddMethod={(slot) => <AddPaymentMethodDialog {...slot} kinds={["account", "wallet"]} />}
        onSubmit={async (values) => {
          await create.mutateAsync(toBody(values))
          toast.success(INCOME_FORM.added)
          overlay.close()
        }}
        onCancel={overlay.close}
      />
    </Overlay>
  )
}

export { NewIncomeOverlay }
