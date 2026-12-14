import { useQuery } from "@tanstack/react-query"
import { Outlet } from "react-router"
import { PageHeader } from "@/components/page-header"
import { incomeSourcesQuery } from "@/features/income/api/income"
import { IncomeBoard } from "@/features/income/components/income-board"
import { INCOME } from "@/features/income/constants"
import { INCOME_PATH, newIncomePath } from "@/features/income/utils/paths"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"

function IncomePage() {
  const incomes = useQuery(incomeSourcesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const paymentMethodNames = new Map(methods.data?.map((method) => [method.id, method.name]))

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader className="mb-2" title={INCOME.title} />
      <IncomeBoard
        incomes={incomes.data}
        isPending={incomes.isPending}
        isError={incomes.isError}
        onRetry={() => void incomes.refetch()}
        paymentMethodNames={paymentMethodNames}
        newPath={newIncomePath}
        editPath={(income) => `${INCOME_PATH}/${income.id}`}
      />
      <Outlet />
    </div>
  )
}

export { IncomePage }
