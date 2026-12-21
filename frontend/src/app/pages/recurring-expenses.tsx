import { Outlet } from "react-router"
import { ExpensesContent } from "@/app/pages/expenses-content"
import { RECURRING_EXPENSES_PATH } from "@/config/paths"

function RecurringExpensesPage() {
  return (
    <>
      <ExpensesContent base={RECURRING_EXPENSES_PATH} canPay />
      <Outlet />
    </>
  )
}

export { RecurringExpensesPage }
