import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Outlet, useNavigate } from "react-router"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { PageHeader } from "@/components/page-header"
import { incomeSourcesQuery } from "@/features/income/api/income"
import { type TaxProfile, taxProfileQuery } from "@/features/income/api/tax-profile"
import { IncomeBoard } from "@/features/income/components/income-board"
import { NoIncomeToggle } from "@/features/income/components/no-income-toggle"
import { TaxSection } from "@/features/income/components/tax-section"
import { INCOME, TAX } from "@/features/income/constants"
import { INCOME_PATH, newIncomePath } from "@/features/income/utils/paths"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { useSaveTaxProfile } from "@/app/hooks/use-save-tax-profile"

const MONOTRIBUTO_PATH = `${INCOME_PATH}/monotributo`

type Choice = Exclude<TaxProfile["status"], "monotributo">

function IncomePage() {
  const navigate = useNavigate()
  const incomes = useQuery(incomeSourcesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const profile = useQuery(taxProfileQuery)
  const save = useSaveTaxProfile()
  // Dejar el monotributo con la cuota sumada a los gastos la quita: antes se confirma
  const [leaving, setLeaving] = useState<Choice | null>(null)
  const paymentMethodNames = new Map(methods.data?.map((method) => [method.id, method.name]))

  async function saveChoice(status: Choice) {
    try {
      await save.mutateAsync(status === "none" ? { status, no_income: false } : { status })
    } catch {
      toast.error(TAX.saveFailed)
    }
  }

  async function toggleNoIncome(checked: boolean) {
    try {
      await save.mutateAsync({ status: "none", no_income: checked })
    } catch {
      toast.error(TAX.saveFailed)
    }
  }

  function choose(status: TaxProfile["status"]) {
    if (status === "monotributo") {
      void navigate(MONOTRIBUTO_PATH)
      return
    }
    if (profile.data?.status === "monotributo" && profile.data.fee_in_expenses) setLeaving(status)
    else void saveChoice(status)
  }

  // Solo sin condición fiscal: con una, "no tengo ingresos propios" no convive
  const noIncome = profile.data?.status === "none" ? profile.data.no_income : undefined

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeader className="mb-2" title={INCOME.title} />
      <IncomeBoard
        incomes={incomes.data}
        isPending={incomes.isPending}
        isError={incomes.isError}
        onRetry={() => void incomes.refetch()}
        paymentMethodNames={paymentMethodNames}
        newPath={newIncomePath}
        editPath={(income) => `${INCOME_PATH}/${income.id}`}
        emptyExtra={
          noIncome !== undefined && (
            <NoIncomeToggle checked={noIncome} disabled={save.isPending} onCheckedChange={(checked) => void toggleNoIncome(checked)} />
          )
        }
      />
      <TaxSection
        profile={profile.data}
        isPending={profile.isPending}
        isError={profile.isError}
        onRetry={() => void profile.refetch()}
        onChoose={choose}
        monotributoPath={MONOTRIBUTO_PATH}
        disabled={save.isPending}
      />
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => {
          if (!open) setLeaving(null)
        }}
        title={TAX.leaveTitle}
        description={TAX.leaveDescription}
        confirmLabel={TAX.leaveConfirm}
        cancelLabel={TAX.leaveCancel}
        onConfirm={async () => {
          if (leaving) await save.mutateAsync(leaving === "none" ? { status: leaving, no_income: false } : { status: leaving })
          setLeaving(null)
        }}
        errorMessage={() => TAX.saveFailed}
      />
      <Outlet />
    </div>
  )
}

export { IncomePage }
