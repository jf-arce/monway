import { useQuery } from "@tanstack/react-query"
import { Trash2 } from "lucide-react"
import { useState } from "react"
import { Navigate, useParams } from "react-router"
import { toast } from "sonner"
import { AddPaymentMethodDialog } from "@/app/pages/add-payment-method-dialog"
import { ExpenseLoadError } from "@/app/pages/expense-load-error"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Overlay } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { incomeSourcesQuery } from "@/features/income/api/income"
import { IncomeForm } from "@/features/income/components/income-form"
import { DELETE_INCOME, INCOME_FORM, KIND_LABELS } from "@/features/income/constants"
import { INCOME_PATH } from "@/features/income/utils/paths"
import { useIncomeActions } from "@/features/income/hooks/use-income-actions"
import { toBody } from "@/features/income/utils/to-body"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { useRouteOverlay } from "@/hooks/use-route-overlay"
import { amountToText } from "@/lib/money"

function EditIncomeOverlay({ base = INCOME_PATH }: { base?: string }) {
  const { incomeId } = useParams()
  const overlay = useRouteOverlay(base)
  const incomes = useQuery(incomeSourcesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const { update, remove } = useIncomeActions()
  const [confirming, setConfirming] = useState(false)

  if ((incomes.isError && !incomes.data) || (methods.isError && !methods.data)) {
    return (
      <ExpenseLoadError
        title={INCOME_FORM.editTitle}
        overlay={overlay}
        message={INCOME_FORM.loadFailed}
        onRetry={() => void Promise.all([incomes.refetch(), methods.refetch()])}
      />
    )
  }
  if (incomes.isPending || !methods.data) return null
  const income = incomes.data.find((candidate) => candidate.id === incomeId)
  if (!income) return <Navigate to={base} replace />

  const sameKind = incomes.data.filter((candidate) => candidate.kind === income.kind).length > 1

  return (
    <Overlay {...overlay.props} title={INCOME_FORM.editTitle} description={KIND_LABELS[income.kind]}>
      <IncomeForm
        kind={income.kind}
        methods={methods.data}
        nameVisible={sameKind || income.name !== ""}
        renderAddMethod={(slot) => <AddPaymentMethodDialog {...slot} kinds={["account", "wallet"]} />}
        initialValues={{
          name: income.name,
          amount_kind: income.amount_kind,
          amount: income.amount_cents === null ? "" : amountToText(income.amount_cents),
          currency: income.currency,
          frequency: income.frequency,
          // Se muestra el próximo cobro, no la fecha con la que se cargó
          starts_on: income.next_due_on ?? "",
          deposit_to_id: income.deposit_to_id ?? "",
          has_bonus: income.has_bonus,
        }}
        submitLabel={INCOME_FORM.submitEdit}
        onSubmit={async (values) => {
          // Sin cambios en la fecha ni en la frecuencia se conserva la original: un 31 que cayó en febrero tiene que volver a ser 31.
          const unchanged = values.starts_on === income.next_due_on && values.frequency === income.frequency
          const startsOn = unchanged && income.starts_on ? income.starts_on : values.starts_on
          await update.mutateAsync({ id: income.id, body: toBody({ ...values, starts_on: startsOn }) })
          toast.success(INCOME_FORM.saved)
          overlay.close()
        }}
        onCancel={overlay.close}
        extraAction={
          <Button type="button" variant="destructive" size="lg" className="lg:mr-auto" onClick={() => setConfirming(true)}>
            <Trash2 aria-hidden />
            {DELETE_INCOME.action}
          </Button>
        }
      />
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={DELETE_INCOME.title}
        description={DELETE_INCOME.description(KIND_LABELS[income.kind])}
        confirmLabel={DELETE_INCOME.confirm}
        cancelLabel={DELETE_INCOME.cancel}
        onConfirm={async () => {
          await remove.mutateAsync(income.id)
          toast.success(DELETE_INCOME.deleted)
          overlay.close()
        }}
        errorMessage={() => DELETE_INCOME.failed}
      />
    </Overlay>
  )
}

export { EditIncomeOverlay }
