import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { useRecurringPayment } from "@/app/hooks/use-recurring-payment"
import { categoriesQuery } from "@/features/categories/api/categories"
import { EXPENSE_FORM, RECURRING_PAYMENT } from "@/features/expenses/constants"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { recurringExpensesQuery, recurringSummaryQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { ExpenseBoard } from "@/features/recurring-expenses/components/expense-board"
import { RecurringSummary } from "@/features/recurring-expenses/components/recurring-summary"
import { DELETE_EXPENSE, EXPENSES } from "@/features/recurring-expenses/constants"
import { useRecurringExpenseActions } from "@/features/recurring-expenses/hooks/use-recurring-expense-actions"

// El tablero que usan Gastos y el paso 2 de Primeros pasos; `base` es la ruta de cada una
function ExpensesContent({ base, canPay = false }: { base: string; canPay?: boolean }) {
  const expenses = useQuery(recurringExpensesQuery)
  const categories = useQuery(categoriesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const { payAsUsual } = useRecurringPayment()
  const { remove } = useRecurringExpenseActions()
  // Primeros pasos es una carga inicial: ahí no hay totales
  const summary = useQuery({ ...recurringSummaryQuery, enabled: canPay })
  const next = expenses.data?.toSorted((a, b) => a.next_due_on.localeCompare(b.next_due_on))[0]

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
      keepAddCard={!canPay}
      // En Gastos la pestaña ya dice que es recurrente
      addLabel={canPay ? EXPENSE_FORM.newTitle : EXPENSES.add}
      summary={
        canPay && (
          <RecurringSummary
            totals={summary.data}
            isError={summary.isError}
            onRetry={() => void summary.refetch()}
            next={next}
          />
        )
      }
      onDelete={async (expense) => {
        await remove.mutateAsync(expense.id)
        toast.success(DELETE_EXPENSE.deleted)
      }}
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
