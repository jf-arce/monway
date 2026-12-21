import { useQuery } from "@tanstack/react-query"
import { Plus } from "lucide-react"
import { Link, Outlet, useLocation } from "react-router"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"
import { ExpenseViews } from "@/app/pages/expense-views"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import { EXPENSE_VIEW_HINTS } from "@/config/expense-kinds"
import { RECURRING_EXPENSES_PATH, withNew } from "@/config/paths"
import { expenseMonthQuery } from "@/features/expenses/api/expenses"
import { EXPENSE_FORM } from "@/features/expenses/constants"
import { isoMonth } from "@/features/expenses/utils/months"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { EXPENSES } from "@/features/recurring-expenses/constants"
import { useSpace } from "@/hooks/use-space"

// Título y pestañas comunes a las vistas de Gastos: quedan montados al cambiar, así la pestaña se desliza
function ExpensesLayout() {
  const space = useSpace()
  const { pathname, search } = useLocation()
  const current = pathname.startsWith(RECURRING_EXPENSES_PATH) ? "recurring" : "daily"
  const canAddExpense = useCanAddExpense()
  const month = useQuery({ ...expenseMonthQuery(space, isoMonth(new Date())), enabled: current === "daily" })
  const recurring = useQuery({ ...recurringExpensesQuery, enabled: current === "recurring" })
  // Sin gastos, la vista ya ofrece cargar el primero con su card punteada
  const count = current === "daily" ? month.data?.expenses.length : recurring.data?.length
  const add =
    current === "recurring"
      ? { to: `${RECURRING_EXPENSES_PATH}/new`, label: EXPENSES.add }
      : {
          to: { pathname, search: withNew(search, "daily") },
          label: space.kind === "personal" ? EXPENSE_FORM.newDailyTitle : EXPENSE_FORM.newTitle,
        }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader className="mb-2" title={EXPENSES.title} />
      {/* Los gastos que se repiten todavía son solo de Personal: en un hogar no hay entre qué elegir */}
      <div className="flex flex-col gap-3 empty:hidden sm:flex-row sm:items-center">
        {space.kind === "personal" && <ExpenseViews current={current} />}
        {canAddExpense && !!count && (
          <Link to={add.to} className={buttonVariants({ size: "lg", className: "sm:ml-auto" })}>
            <Plus aria-hidden />
            {add.label}
          </Link>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{EXPENSE_VIEW_HINTS[current]}</p>
      <Outlet />
    </div>
  )
}

export { ExpensesLayout }
