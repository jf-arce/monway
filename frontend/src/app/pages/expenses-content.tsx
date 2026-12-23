import { useQuery } from "@tanstack/react-query"
import { useLocation } from "react-router"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { SummarySkeleton } from "@/components/expenses-skeleton"
import { useRecurringPayment } from "@/app/hooks/use-recurring-payment"
import { categoriesQuery } from "@/features/categories/api/categories"
import { EXPENSE_FORM, RECURRING_PAYMENT } from "@/features/expenses/constants"
import { paymentMethodsQuery } from "@/features/payment-methods/api/payment-methods"
import { MethodIcon } from "@/features/payment-methods/components/method-icon"
import { type RecurringExpense, recurringExpensesQuery, recurringSummaryQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { ExpenseBoard } from "@/features/recurring-expenses/components/expense-board"
import { type NextPayment, RecurringProgress } from "@/features/recurring-expenses/components/recurring-progress"
import { DELETE_EXPENSE, EXPENSES, SUMMARY } from "@/features/recurring-expenses/constants"
import { amountsLabel } from "@/features/recurring-expenses/utils/amount-totals"
import { dueLabel } from "@/features/recurring-expenses/utils/due-label"
import { highlightedIn } from "@/features/recurring-expenses/utils/highlight"
import { statusGroups } from "@/features/recurring-expenses/utils/status-groups"
import { useRecurringExpenseActions } from "@/features/recurring-expenses/hooks/use-recurring-expense-actions"
import { formatAmount } from "@/lib/money"

function nextPayment(expense: RecurringExpense): NextPayment {
  const { text, overdue } = dueLabel(expense)
  const amount =
    expense.amount_cents === null ? EXPENSES.variableAmount : formatAmount(expense.amount_cents, expense.currency)
  return { name: expense.name, detail: `${text} · ${amount}`, overdue }
}

// El tablero que usan Gastos y el paso 2 de Primeros pasos; `base` es la ruta de cada una
function ExpensesContent({ base, canPay = false }: { base: string; canPay?: boolean }) {
  const expenses = useQuery(recurringExpensesQuery)
  const categories = useQuery(categoriesQuery)
  const methods = useQuery(paymentMethodsQuery)
  const { payAsUsual } = useRecurringPayment()
  const { remove } = useRecurringExpenseActions()
  const highlightedId = highlightedIn(useLocation().state)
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
  const next = expenses.data?.toSorted((a, b) => a.next_due_on.localeCompare(b.next_due_on))[0]
  let progress = <SummarySkeleton />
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
        nothingPaid={totals.paid_ars_cents + totals.paid_usd_cents === 0}
        next={next && nextPayment(next)}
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
      imagePath={canPay ? (expense) => `${base}/${expense.id}/image` : undefined}
      keepAddCard={!canPay}
      // En Gastos la pestaña ya dice que es recurrente
      addLabel={canPay ? EXPENSE_FORM.newTitle : EXPENSES.add}
      summary={canPay && progress}
      highlightedId={highlightedId}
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
