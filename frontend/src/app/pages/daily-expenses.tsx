import { useQuery } from "@tanstack/react-query"
import { Outlet, useLocation } from "react-router"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"
import { AddCard } from "@/components/add-card"
import { dailyExpensesPath, withNew } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { expenseMonthQuery } from "@/features/expenses/api/expenses"
import { ExpenseList } from "@/features/expenses/components/expense-list"
import { ListEmpty, ListError, ListLoading } from "@/features/expenses/components/list-status"
import { MonthTotals } from "@/features/expenses/components/month-totals"
import { DAILY, EXPENSE_FORM } from "@/features/expenses/constants"
import { isoMonth } from "@/features/expenses/utils/months"
import { useSpace } from "@/hooks/use-space"

function MonthContent() {
  const space = useSpace()
  const month = useQuery(expenseMonthQuery(space, isoMonth(new Date())))
  const categories = useQuery(categoriesQuery)

  if (month.isPending || categories.isPending) return <ListLoading />
  if (!month.data || !categories.data) {
    return <ListError onRetry={() => void Promise.all([month.refetch(), categories.refetch()])} />
  }

  const { expenses, total_ars_cents: total, today_ars_cents: today } = month.data
  if (expenses.length === 0) return <ListEmpty title={DAILY.emptyTitle} description={DAILY.emptyDescription} />

  return (
    <>
      <MonthTotals
        totals={[
          { label: DAILY.thisMonth, cents: total },
          { label: DAILY.today, cents: today ?? 0 },
        ]}
      />
      <ExpenseList
        expenses={expenses}
        categories={categories.data}
        detailPath={(expense) => `${dailyExpensesPath(space)}/${expense.id}`}
      />
    </>
  )
}

function DailyExpensesPage() {
  const space = useSpace()
  const { pathname, search } = useLocation()
  const canAddExpense = useCanAddExpense()

  return (
    <>
      {canAddExpense && (
        <AddCard
          to={{ pathname, search: withNew(search, "daily") }}
          label={space.kind === "personal" ? EXPENSE_FORM.newDailyTitle : EXPENSE_FORM.newTitle}
        />
      )}
      <MonthContent />
      <Outlet />
    </>
  )
}

export { DailyExpensesPage }
