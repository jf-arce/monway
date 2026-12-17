import { Outlet } from "react-router"
import { IncomeContent } from "@/app/pages/income-content"
import { PageHeader } from "@/components/page-header"
import { INCOME } from "@/features/income/constants"
import { INCOME_PATH } from "@/features/income/utils/paths"

function IncomePage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeader className="mb-2" title={INCOME.title} />
      <IncomeContent base={INCOME_PATH} />
      <Outlet />
    </div>
  )
}

export { IncomePage }
