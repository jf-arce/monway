import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { Overlay } from "@/components/overlay"
import { taxProfileQuery } from "@/features/income/api/tax-profile"
import { MonotributoForm } from "@/features/income/components/monotributo-form"
import { MONOTRIBUTO_FORM, TAX } from "@/features/income/constants"
import { INCOME_PATH } from "@/features/income/utils/paths"
import { toMonotributoBody } from "@/features/income/utils/to-monotributo-body"
import { useRouteOverlay } from "@/hooks/use-route-overlay"
import { useSaveTaxProfile } from "@/app/hooks/use-save-tax-profile"
import { amountToText } from "@/lib/money"

function MonotributoOverlay({ base = INCOME_PATH }: { base?: string }) {
  const overlay = useRouteOverlay(base)
  const profile = useQuery(taxProfileQuery)
  const save = useSaveTaxProfile()

  if (profile.isError && !profile.data) {
    return (
      <ExpenseLoadError
        title={MONOTRIBUTO_FORM.title}
        overlay={overlay}
        message={MONOTRIBUTO_FORM.loadFailed}
        onRetry={() => void profile.refetch()}
      />
    )
  }
  // El formulario toma sus valores una sola vez
  if (!profile.data) return null
  const current = profile.data.status === "monotributo" ? profile.data : undefined

  return (
    <Overlay {...overlay.props} title={MONOTRIBUTO_FORM.title}>
      <MonotributoForm
        initialValues={
          current && {
            category: current.category,
            fee: current.fee_cents === null ? "" : amountToText(current.fee_cents),
            fee_due_day: current.fee_due_day === null ? "" : String(current.fee_due_day),
            add_fee_to_expenses: current.fee_in_expenses,
          }
        }
        onSubmit={async (values) => {
          await save.mutateAsync(toMonotributoBody(values))
          toast.success(TAX.saved)
          overlay.close()
        }}
        onCancel={overlay.close}
      />
    </Overlay>
  )
}

export { MonotributoOverlay }
