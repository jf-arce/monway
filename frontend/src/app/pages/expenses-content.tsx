import { useQuery } from "@tanstack/react-query"
import { categoriesQuery } from "@/features/categories/api/categories"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { type AmountKind, recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { ExpenseBoard } from "@/features/recurring-expenses/components/expense-board"

// El tablero que usan Gastos y el paso 2 de Primeros pasos; `base` es la ruta de cada una
function ExpensesContent({ base, kind }: { base: string; kind?: AmountKind }) {
  const expenses = useQuery(recurringExpensesQuery)
  const categories = useQuery(categoriesQuery)
  const methods = useQuery(paymentMethodsQuery)

  const categoryIcons = new Map(categories.data?.map((category) => [category.id, category.icon]))
  const paymentMethodNames = new Map(methods.data?.map((method) => [method.id, method.name]))

  return (
    <ExpenseBoard
      expenses={expenses.data}
      kind={kind}
      isPending={expenses.isPending}
      isError={expenses.isError}
      onRetry={() => void expenses.refetch()}
      categoryIcons={categoryIcons}
      paymentMethodNames={paymentMethodNames}
      newPath={`${base}/new`}
      suggestionPath={(name) => `${base}/new?${new URLSearchParams({ suggestion: name })}`}
      editPath={(expense) => `${base}/${expense.id}`}
    />
  )
}

export { ExpensesContent }
