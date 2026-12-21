import { useQuery } from "@tanstack/react-query"
import { Outlet, useLocation } from "react-router"
import { useDeleteExpense } from "@/app/hooks/use-delete-expense"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"
import { ActionsMenu } from "@/components/actions-menu"
import { AddCard } from "@/components/add-card"
import { spacePath, withNew } from "@/config/paths"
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
  const { pathname, search } = useLocation()
  const canAddExpense = useCanAddExpense()
  const { removal } = useDeleteExpense(space)
  const month = useQuery(expenseMonthQuery(space, isoMonth(new Date())))
  const categories = useQuery(categoriesQuery)

  if (month.isPending || categories.isPending) return <ListLoading />
  if (!month.data || !categories.data) {
    return <ListError onRetry={() => void Promise.all([month.refetch(), categories.refetch()])} />
  }

  const { expenses, total_ars_cents: total, today_ars_cents: today } = month.data
  if (expenses.length === 0) {
    return (
      <>
        {canAddExpense && (
          <AddCard
            to={{ pathname, search: withNew(search, "daily") }}
            label={space.kind === "personal" ? EXPENSE_FORM.newDailyTitle : EXPENSE_FORM.newTitle}
          />
        )}
        <ListEmpty title={DAILY.emptyTitle} description={DAILY.emptyDescription} />
      </>
    )
  }
  const categoryNames = new Map(categories.data.map(({ id, name }) => [id, name]))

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
        detailPath={(expense) => `${spacePath(space, "expenses")}/${expense.id}`}
        renderActions={(expense) => {
          if (!expense.can_edit) return null
          const categoryName = categoryNames.get(expense.category_id)
          return (
            <ActionsMenu
              name={expense.note || (categoryName ?? "")}
              editTo={`${spacePath(space, "expenses")}/${expense.id}/edit`}
              removal={removal(expense, categoryName)}
            />
          )
        }}
      />
    </>
  )
}

function DailyExpensesPage() {
  return (
    <>
      <MonthContent />
      <Outlet />
    </>
  )
}

export { DailyExpensesPage }
