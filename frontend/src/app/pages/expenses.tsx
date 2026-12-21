import { Outlet } from "react-router"
import { ExpenseViews } from "@/app/pages/expense-views"
import { ExpensesContent } from "@/app/pages/expenses-content"
import { PageHeader } from "@/components/page-header"
import { recurringExpensesPath } from "@/config/paths"
import type { AmountKind } from "@/features/recurring-expenses/api/recurring-expenses"
import { EXPENSES } from "@/features/recurring-expenses/constants"

function ExpensesPage({ kind }: { kind: AmountKind }) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader className="mb-2" title={EXPENSES.title} />
      <ExpenseViews current={kind} />
      <ExpensesContent kind={kind} base={recurringExpensesPath(kind)} />
      <Outlet />
    </div>
  )
}

export { ExpensesPage }
