import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Link, Outlet, useLocation } from "react-router"
import { useDeleteExpense } from "@/app/hooks/use-delete-expense"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"
import { RowActions } from "@/components/actions-menu"
import { AddCard } from "@/components/add-card"
import { Button, buttonVariants } from "@/components/ui/button"
import { spacePath, withNew } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { expenseMonthQuery } from "@/features/expenses/api/expenses"
import { ExpenseTable } from "@/features/expenses/components/expense-table"
import { ListEmpty, ListError, ListLoading } from "@/features/expenses/components/list-status"
import { MonthSummary } from "@/features/expenses/components/month-summary"
import { DAILY, EXPENSE_FORM, MONTH_SUMMARY } from "@/features/expenses/constants"
import { monthPace } from "@/features/expenses/utils/month-pace"
import { isoDay, isoMonth, shiftMonth } from "@/features/expenses/utils/months"
import { useSpace } from "@/hooks/use-space"

function MonthContent() {
  const space = useSpace()
  const { pathname, search } = useLocation()
  const canAddExpense = useCanAddExpense()
  const { removal } = useDeleteExpense(space)
  const currentMonth = isoMonth(new Date())
  const month = useQuery(expenseMonthQuery(space, currentMonth))
  // Solo para comparar: si falla, el resumen va sin comparación
  const previous = useQuery(expenseMonthQuery(space, shiftMonth(currentMonth, -1)))
  const [selected, setSelected] = useState<string | null>(null)
  const categories = useQuery(categoriesQuery)

  if (month.isPending || previous.isPending || categories.isPending) return <ListLoading />
  if (!month.data || !categories.data) {
    return <ListError onRetry={() => void Promise.all([month.refetch(), categories.refetch()])} />
  }

  const { expenses, total_ars_cents: total, today_ars_cents: today } = month.data
  const previousMonths = (
    <Link
      to={{ pathname: spacePath(space, "transactions"), search: `?month=${shiftMonth(currentMonth, -1)}` }}
      className={buttonVariants({ variant: "ghost", className: "self-center" })}
    >
      {DAILY.previousMonths}
    </Link>
  )
  if (expenses.length === 0) {
    return (
      <>
        {canAddExpense && (
          <AddCard
            to={{ pathname, search: withNew(search, "daily") }}
            label={EXPENSE_FORM.newTitle}
          />
        )}
        <ListEmpty title={DAILY.emptyTitle} description={DAILY.emptyDescription} />
        {previousMonths}
      </>
    )
  }
  const categoryNames = new Map(categories.data.map(({ id, name }) => [id, name]))
  const pace = monthPace(expenses, previous.data?.expenses ?? [])
  const rises = pace.rises.map((rise) => ({ ...rise, name: categoryNames.get(rise.categoryId) ?? "" }))
  // Si la categoría deja de figurar, por ejemplo al borrar su último gasto, el filtro se va solo
  const filter = rises.find((rise) => rise.categoryId === selected)
  const visible = filter ? expenses.filter((expense) => expense.category_id === filter.categoryId) : expenses

  return (
    <>
      <MonthSummary
        totalCents={total}
        todayCents={today ?? 0}
        todayCount={expenses.filter((expense) => expense.spent_on === isoDay(new Date())).length}
        difference={pace.difference}
        series={pace.series}
        rises={rises}
        selected={selected}
        onSelect={setSelected}
      />
      {filter && (
        <p role="status" className="flex flex-wrap items-center justify-between gap-2 text-sm">
          {MONTH_SUMMARY.filtering(filter.name)}
          <Button variant="outline" onClick={() => setSelected(null)}>
            {MONTH_SUMMARY.clearFilter}
          </Button>
        </p>
      )}
      <ExpenseTable
        expenses={visible}
        categories={categories.data}
        detailPath={(expense) => `${spacePath(space, "expenses")}/${expense.id}`}
        renderActions={(expense) => {
          if (!expense.can_edit) return null
          const categoryName = categoryNames.get(expense.category_id)
          return (
            <RowActions
              name={expense.note || (categoryName ?? "")}
              editTo={`${spacePath(space, "expenses")}/${expense.id}/edit`}
              removal={removal(expense, categoryName)}
            />
          )
        }}
      />
      {previousMonths}
    </>
  )
}

function DailyExpensesPage() {
  const space = useSpace()

  return (
    <>
      <MonthContent key={spacePath(space, "expenses")} />
      <Outlet />
    </>
  )
}

export { DailyExpensesPage }
