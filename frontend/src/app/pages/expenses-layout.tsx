import { useQuery } from "@tanstack/react-query"
import { Plus } from "lucide-react"
import { Link, Outlet, useLocation, useSearchParams } from "react-router"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"
import { type ExpenseView, ExpenseViews } from "@/app/pages/expense-views"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import { DAILY_EXPENSES_PATH, MONTH_PARAM, RECURRING_EXPENSES_PATH, withNew } from "@/config/paths"
import { expenseMonthQuery } from "@/features/expenses/api/expenses"
import { EXPENSE_FORM } from "@/features/expenses/constants"
import { isoMonth, monthFrom } from "@/features/expenses/utils/months"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { EXPENSES } from "@/features/recurring-expenses/constants"
import { useSpace } from "@/hooks/use-space"

// Título y pestañas comunes a las vistas de Gastos: quedan montados al cambiar, así la pestaña se desliza
function ExpensesLayout() {
  const space = useSpace()
  const { pathname, search } = useLocation()
  const [params] = useSearchParams()
  let current: ExpenseView = "all"
  if (pathname.startsWith(DAILY_EXPENSES_PATH)) current = "daily"
  else if (pathname.startsWith(RECURRING_EXPENSES_PATH)) current = "recurring"
  const canAddExpense = useCanAddExpense()
  const currentMonth = isoMonth(new Date())
  const shownMonth = current === "all" ? monthFrom(params.get(MONTH_PARAM)) : currentMonth
  const month = useQuery({ ...expenseMonthQuery(space, shownMonth), enabled: current !== "recurring" })
  const recurring = useQuery({ ...recurringExpensesQuery, enabled: current === "recurring" })
  const count = {
    all: month.data?.expenses.length,
    daily: month.data?.expenses.filter((expense) => !expense.is_recurring_payment).length,
    recurring: recurring.data?.length,
  }[current]
  // Sin gastos, la vista ya ofrece cargar el primero con su card punteada. Un mes anterior vacío no la tiene
  const showAdd = canAddExpense && (!!count || shownMonth !== currentMonth)
  const addTo =
    current === "recurring"
      ? `${RECURRING_EXPENSES_PATH}/new`
      : { pathname, search: withNew(search, current === "all" ? "expense" : "daily") }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader className="mb-2" title={EXPENSES.title} />
      {/* Los gastos que se repiten todavía son solo de Personal: en un hogar no hay entre qué elegir */}
      <div className="flex flex-col gap-3 empty:hidden sm:flex-row sm:items-center">
        {space.kind === "personal" && <ExpenseViews current={current} />}
        {showAdd && (
          <Link to={addTo} className={buttonVariants({ size: "lg", className: "sm:ml-auto" })}>
            <Plus aria-hidden />
            {EXPENSE_FORM.newTitle}
          </Link>
        )}
      </div>
      <Outlet />
    </div>
  )
}

export { ExpensesLayout }
