import { useLocation } from "react-router"
import { AddExpenseOverlay } from "@/app/pages/add-expense-overlay"
import { ExpenseKindOverlay } from "@/app/pages/expense-kind-overlay"
import { NewRecurringExpenseOverlay } from "@/app/pages/new-recurring-expense-overlay"
import { isNew, withoutNew } from "@/config/paths"
import { useSpace } from "@/hooks/use-space"

// Lo que abre el + según `?new=`. En un hogar solo hay gastos del día a día, así que no se pregunta
function NewExpenseDialogs() {
  const space = useSpace()
  const { pathname, search } = useLocation()

  if (space.kind === "household") return isNew(search, "expense") || isNew(search, "daily") ? <AddExpenseOverlay /> : null

  if (isNew(search, "expense")) return <ExpenseKindOverlay />
  if (isNew(search, "daily")) return <AddExpenseOverlay />
  if (isNew(search, "recurring")) {
    return <NewRecurringExpenseOverlay back={{ pathname, search: withoutNew(search) }} replace />
  }
  return null
}

export { NewExpenseDialogs }
