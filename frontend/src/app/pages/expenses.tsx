import { Outlet } from "react-router"
import { ExpenseViews } from "@/app/pages/expense-views"
import { ExpensesContent } from "@/app/pages/expenses-content"
import { PageHeader } from "@/components/page-header"
import { PERSONAL, spacePath } from "@/config/paths"
import { EXPENSES } from "@/features/recurring-expenses/constants"

const BASE_PATH = spacePath(PERSONAL, "expenses")

function ExpensesPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader className="mb-2" title={EXPENSES.title} />
      <ExpenseViews current="repeating" />
      <ExpensesContent base={BASE_PATH} />
      <Outlet />
    </div>
  )
}

export { ExpensesPage }
