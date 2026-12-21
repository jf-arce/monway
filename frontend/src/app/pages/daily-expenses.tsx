import { useQuery } from "@tanstack/react-query"
import { Outlet } from "react-router"
import { ExpenseViews } from "@/app/pages/expense-views"
import { PageHeader } from "@/components/page-header"
import { dailyExpensesPath } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { expenseMonthQuery } from "@/features/expenses/api/expenses"
import { ExpenseList } from "@/features/expenses/components/expense-list"
import { ListEmpty, ListError, ListLoading } from "@/features/expenses/components/list-status"
import { MonthTotals } from "@/features/expenses/components/month-totals"
import { DAILY } from "@/features/expenses/constants"
import { isoMonth } from "@/features/expenses/utils/months"
import { EXPENSES } from "@/features/recurring-expenses/constants"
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

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <PageHeader className="mb-2" title={EXPENSES.title} />
      {/* Los gastos que se repiten todavía son solo de Personal: en un hogar no hay entre qué elegir */}
      {space.kind === "personal" && <ExpenseViews current="daily" />}
      <MonthContent />
      <Outlet />
    </div>
  )
}

export { DailyExpensesPage }
