import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { incomeSourcesQuery } from "@/features/income/api/income"
import { type TaxProfile, taxProfileQuery } from "@/features/income/api/tax-profile"
import { IncomeBoard } from "@/features/income/components/income-board"
import { NoIncomeToggle } from "@/features/income/components/no-income-toggle"
import { TaxSection } from "@/features/income/components/tax-section"
import { DELETE_INCOME, TAX } from "@/features/income/constants"
import { useIncomeActions } from "@/features/income/hooks/use-income-actions"
import { newIncomePath } from "@/features/income/utils/paths"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { useSaveTaxProfile } from "@/app/hooks/use-save-tax-profile"

type Choice = Exclude<TaxProfile["status"], "monotributo">

// La pantalla que usan Ingresos y el paso 3 de Primeros pasos; `base` es la ruta de cada una
function IncomeContent({ base }: { base: string }) {
  const monotributoPath = `${base}/monotributo`
  const navigate = useNavigate()
  const incomes = useQuery(incomeSourcesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const profile = useQuery(taxProfileQuery)
  const save = useSaveTaxProfile()
  const { remove } = useIncomeActions()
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
      void navigate(monotributoPath)
      return
    }
    if (profile.data?.status === "monotributo" && profile.data.fee_in_expenses) setLeaving(status)
    else void saveChoice(status)
  }

  // Solo sin condición fiscal: con una, "no tengo ingresos propios" no convive
  const noIncome = profile.data?.status === "none" ? profile.data.no_income : undefined

  return (
    <div className="flex flex-col gap-8">
      <IncomeBoard
        incomes={incomes.data}
        isPending={incomes.isPending}
        isError={incomes.isError}
        onRetry={() => void incomes.refetch()}
        paymentMethodNames={paymentMethodNames}
        newPath={(kind) => newIncomePath(kind, base)}
        editPath={(income) => `${base}/${income.id}`}
        onDelete={async (income) => {
          await remove.mutateAsync(income.id)
          toast.success(DELETE_INCOME.deleted)
        }}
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
        monotributoPath={monotributoPath}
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
    </div>
  )
}

export { IncomeContent }
