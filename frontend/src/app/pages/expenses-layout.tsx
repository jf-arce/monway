import { Outlet, useLocation } from "react-router"
import { ExpenseViews } from "@/app/pages/expense-views"
import { PageHeader } from "@/components/page-header"
import { EXPENSE_VIEW_HINTS } from "@/config/expense-kinds"
import { dailyExpensesPath, PERSONAL, recurringExpensesPath } from "@/config/paths"
import { EXPENSES } from "@/features/recurring-expenses/constants"
import { useSpace } from "@/hooks/use-space"

// Título y pestañas comunes a las vistas de Gastos: quedan montados al cambiar, así la pestaña se desliza
function ExpensesLayout() {
  const space = useSpace()
  const { pathname } = useLocation()
  const current = space.kind === "household" || pathname.startsWith(dailyExpensesPath(PERSONAL))
    ? "daily"
    : pathname.startsWith(recurringExpensesPath("variable"))
      ? "variable"
      : "fixed"

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader className="mb-2" title={EXPENSES.title} />
      {/* Los gastos que se repiten todavía son solo de Personal: en un hogar no hay entre qué elegir */}
      {space.kind === "personal" && <ExpenseViews current={current} />}
      <p className="text-sm text-muted-foreground">{EXPENSE_VIEW_HINTS[current]}</p>
      <Outlet />
    </div>
  )
}

export { ExpensesLayout }
