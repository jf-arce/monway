import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useRecurringPayment } from "@/app/hooks/use-recurring-payment"
import { categoriesQuery } from "@/features/categories/api/categories"
import { EXPENSE_FORM, RECURRING_PAYMENT } from "@/features/expenses/constants"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { MethodIcon } from "@/features/payment-methods/components/method-icon"
import { recurringExpensesQuery, recurringSummaryQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { ExpenseBoard } from "@/features/recurring-expenses/components/expense-board"
import { RecurringProgress } from "@/features/recurring-expenses/components/recurring-progress"
import { DELETE_EXPENSE, EXPENSES, SUMMARY } from "@/features/recurring-expenses/constants"
import { amountsLabel } from "@/features/recurring-expenses/utils/amount-totals"
import { statusGroups } from "@/features/recurring-expenses/utils/status-groups"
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

  const categoryIcons = new Map(categories.data?.map((category) => [category.id, category.icon]))
  const paymentMethods = new Map(
    methods.data?.map((method) => [method.id, { name: method.name, icon: <MethodIcon method={method} size="xs" /> }]),
  )

  const { data: totals } = summary
  // Lo que falta pagar son los grupos de pendientes
  const remaining = statusGroups(expenses.data ?? [])
    .filter((group) => group.id === "now" || group.id === "later")
    .reduce((count, group) => count + group.expenses.length, 0)
  const onlyDollars = !!totals && totals.paid_ars_cents + totals.pending_ars_cents === 0
  const paid = totals && (onlyDollars ? totals.paid_usd_cents : totals.paid_ars_cents)
  const pending = totals && (onlyDollars ? totals.pending_usd_cents : totals.pending_ars_cents)
  let progress = <Skeleton className="h-12 rounded-xl" aria-busy />
  if (summary.isError) {
    progress = (
      <div className="flex flex-col items-start gap-3">
        <p role="alert">{SUMMARY.loadFailed}</p>
        <Button variant="outline" onClick={() => void summary.refetch()}>
          {SUMMARY.retry}
        </Button>
      </div>
    )
  } else if (totals && paid !== undefined && pending !== undefined) {
    progress = (
      <RecurringProgress
        pending={amountsLabel(totals.pending_ars_cents, totals.pending_usd_cents)}
        paid={amountsLabel(totals.paid_ars_cents, totals.paid_usd_cents)}
        total={amountsLabel(totals.paid_ars_cents + totals.pending_ars_cents, totals.paid_usd_cents + totals.pending_usd_cents)}
        fraction={paid + pending === 0 ? 0 : paid / (paid + pending)}
        remaining={remaining}
        missing={totals.missing_amount_count}
      />
    )
  }

  return (
    <ExpenseBoard
      expenses={expenses.data}
      isPending={expenses.isPending}
      isError={expenses.isError}
      onRetry={() => void expenses.refetch()}
      categoryIcons={categoryIcons}
      paymentMethods={paymentMethods}
      newPath={`${base}/new`}
      suggestionPath={(name) => `${base}/new?${new URLSearchParams({ suggestion: name })}`}
      editPath={(expense) => `${base}/${expense.id}`}
      keepAddCard={!canPay}
      // En Gastos la pestaña ya dice que es recurrente
      addLabel={canPay ? EXPENSE_FORM.newTitle : EXPENSES.add}
      summary={canPay && progress}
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
