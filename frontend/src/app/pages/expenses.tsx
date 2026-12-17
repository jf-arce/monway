import { Outlet } from "react-router"
import { ExpensesContent } from "@/app/pages/expenses-content"
import { PageHeader } from "@/components/page-header"
import { Title } from "@/components/title"
import { PERSONAL, spacePath } from "@/config/paths"
import { EXPENSES } from "@/features/recurring-expenses/constants"
import { useSpace } from "@/hooks/use-space"

const BASE_PATH = spacePath(PERSONAL, "expenses")

function ExpensesPage() {
  const space = useSpace()
  // Los gastos del hogar todavía no existen: bajo un hogar la pantalla sigue vacía
  if (space.kind === "household") return <Title>Gastos</Title>

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader className="mb-2" title={EXPENSES.title} />
      <ExpensesContent base={BASE_PATH} />
      <Outlet />
    </div>
  )
}

export { ExpensesPage }
