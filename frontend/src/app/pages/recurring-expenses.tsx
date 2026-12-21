import { Outlet } from "react-router"
import { ExpensesContent } from "@/app/pages/expenses-content"
import { recurringExpensesPath } from "@/config/paths"
import type { AmountKind } from "@/features/recurring-expenses/api/recurring-expenses"

function ExpensesPage({ kind }: { kind: AmountKind }) {
  return (
    <>
      <ExpensesContent kind={kind} base={recurringExpensesPath(kind)} />
      <Outlet />
    </>
  )
}

export { ExpensesPage }
