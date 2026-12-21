import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { useRecurringPayment } from "@/app/hooks/use-recurring-payment"
import { categoriesQuery } from "@/features/categories/api/categories"
import { RECURRING_PAYMENT } from "@/features/expenses/constants"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { ExpenseBoard } from "@/features/recurring-expenses/components/expense-board"

// El tablero que usan Gastos y el paso 2 de Primeros pasos; `base` es la ruta de cada una
function ExpensesContent({ base, canPay = false }: { base: string; canPay?: boolean }) {
  const expenses = useQuery(recurringExpensesQuery)
  const categories = useQuery(categoriesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const { payAsUsual } = useRecurringPayment()

  const categoryIcons = new Map(categories.data?.map((category) => [category.id, category.icon]))
  const paymentMethodNames = new Map(methods.data?.map((method) => [method.id, method.name]))

  return (
    <ExpenseBoard
      expenses={expenses.data}
      isPending={expenses.isPending}
      isError={expenses.isError}
      onRetry={() => void expenses.refetch()}
      categoryIcons={categoryIcons}
      paymentMethodNames={paymentMethodNames}
      newPath={`${base}/new`}
      suggestionPath={(name) => `${base}/new?${new URLSearchParams({ suggestion: name })}`}
      editPath={(expense) => `${base}/${expense.id}`}
      paymentOf={
        canPay
          ? (expense) => ({
              to: `${base}/${expense.id}/pay`,
              onConfirmDebit: () => {
                const method = methods.data?.find((candidate) => candidate.id === expense.payment_method_id)
                return payAsUsual(expense, method?.kind).catch(() => void toast.error(RECURRING_PAYMENT.debitFailed))
              },
            })
          : undefined
      }
    />
  )
}

export { ExpensesContent }
