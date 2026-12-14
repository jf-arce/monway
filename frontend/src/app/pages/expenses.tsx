import { useQuery } from "@tanstack/react-query"
import { Outlet } from "react-router"
import { PageHeader } from "@/components/page-header"
import { Title } from "@/components/title"
import { PERSONAL, spacePath } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { ExpenseBoard } from "@/features/recurring-expenses/components/expense-board"
import { EXPENSES } from "@/features/recurring-expenses/constants"
import { useSpace } from "@/hooks/use-space"

const BASE_PATH = spacePath(PERSONAL, "expenses")

function ExpensesPage() {
  const space = useSpace()
  // Los gastos del hogar todavía no existen: bajo un hogar la pantalla sigue vacía
  if (space.kind === "household") return <Title>Gastos</Title>
  return <PersonalExpenses />
}

function PersonalExpenses() {
  const expenses = useQuery(recurringExpensesQuery)
  const categories = useQuery(categoriesQuery)
  const methods = useQuery(paymentMethodsQuery)

  const categoryIcons = new Map(categories.data?.map((category) => [category.id, category.icon]))
  const paymentMethodNames = new Map(methods.data?.map((method) => [method.id, method.name]))

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader className="mb-2" title={EXPENSES.title} />
      <ExpenseBoard
        expenses={expenses.data}
        isPending={expenses.isPending}
        isError={expenses.isError}
        onRetry={() => void expenses.refetch()}
        categoryIcons={categoryIcons}
        paymentMethodNames={paymentMethodNames}
        newPath={`${BASE_PATH}/new`}
        suggestionPath={(name) => `${BASE_PATH}/new?${new URLSearchParams({ suggestion: name })}`}
        editPath={(expense) => `${BASE_PATH}/${expense.id}`}
      />
      <Outlet />
    </div>
  )
}

export { ExpensesPage }
