import { useQuery } from "@tanstack/react-query"
import { ArrowRight } from "lucide-react"
import { useState } from "react"
import { Link, Outlet, useLocation } from "react-router"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"
import { ExpenseList } from "@/app/pages/expense-list"
import { AddCard } from "@/components/add-card"
import { RowsSkeleton, SummarySkeleton } from "@/components/expenses-skeleton"
import { DAILY_EXPENSES_PATH, MONTH_PARAM, RECURRING_EXPENSES_PATH, spacePath, withCopy, withNew } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { expenseMonthQuery } from "@/features/expenses/api/expenses"
import { ListEmpty, ListError } from "@/features/expenses/components/list-status"
import { MonthHeader } from "@/features/expenses/components/month-header"
import { RepeatChips } from "@/features/expenses/components/repeat-chips"
import { DAILY, EXPENSE_FORM, MONTH_SUMMARY } from "@/features/expenses/constants"
import { NO_FILTER } from "@/features/expenses/utils/filter-expenses"
import { frequentExpenses } from "@/features/expenses/utils/frequent-expenses"
import { monthPace } from "@/features/expenses/utils/month-pace"
import { isoMonth, monthName, shiftMonth } from "@/features/expenses/utils/months"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { DueNotices } from "@/features/recurring-expenses/components/due-notice"
import { dueStatus } from "@/features/recurring-expenses/utils/due-status"
import { useSpace } from "@/hooks/use-space"
import { formatDueDate } from "@/lib/format-due-date"

const MAX_CHIPS = 4
const MAX_NOTICES = 3

function MonthContent() {
  const space = useSpace()
  const { pathname, search } = useLocation()
  const canAddExpense = useCanAddExpense()
  const currentMonth = isoMonth(new Date())
  const month = useQuery(expenseMonthQuery(space, currentMonth))
  // Solo para sugerir qué repetir: si falla, se sugiere con lo de este mes
  const previous = useQuery(expenseMonthQuery(space, shiftMonth(currentMonth, -1)))
  const categories = useQuery(categoriesQuery)
  // Si fallan, la lista sigue sin aviso
  const recurring = useQuery(recurringExpensesQuery)
  const [filter, setFilter] = useState(NO_FILTER)

  if (month.isPending || previous.isPending || categories.isPending) return (
      <>
        <SummarySkeleton />
        <RowsSkeleton />
      </>
    )
  if (!month.data || !categories.data) {
    return <ListError onRetry={() => void Promise.all([month.refetch(), categories.refetch()])} />
  }

  // Los pagos de recurrentes se ven en Todos y en su pestaña
  const expenses = month.data.expenses.filter((expense) => !expense.is_recurring_payment)
  const { daily_ars_cents: total, today_daily_ars_cents: today } = month.data
  const lastMonth = shiftMonth(currentMonth, -1)
  const previousMonths = (
    <Link
      to={{ pathname: spacePath(space, "expenses"), search: `?${MONTH_PARAM}=${lastMonth}` }}
      className="flex min-h-12 items-center justify-center gap-2 px-4 text-sm font-medium outline-none transition-colors hover:bg-muted/50 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset"
    >
      {DAILY.previousMonth(monthName(lastMonth))}
      <ArrowRight aria-hidden className="size-4" />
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
  const chips = canAddExpense
    ? frequentExpenses([...expenses, ...(previous.data?.expenses ?? [])], MAX_CHIPS).map((expense) => ({
        id: expense.id,
        name: expense.note || (categoryNames.get(expense.category_id) ?? ""),
        to: { pathname, search: withCopy(search, "repeat", expense.id) },
      }))
    : []
  const notices = (recurring.data ?? [])
    .toSorted((a, b) => a.next_due_on.localeCompare(b.next_due_on))
    .flatMap((expense) => {
      const { kind } = dueStatus(expense)
      if (kind !== "overdue" && kind !== "today") return []
      const date = formatDueDate(expense.next_due_on)
      return [
        {
          id: expense.id,
          text: kind === "today" ? DAILY.due.today(expense.name) : DAILY.due.overdue(expense.name, date),
          actionLabel: DAILY.payDueLabel,
          actionAria: DAILY.payDue(expense.name),
          to: `${RECURRING_EXPENSES_PATH}/${expense.id}/pay`,
        },
      ]
    })
    .slice(0, MAX_NOTICES)

  return (
    <>
      <MonthHeader
        label={DAILY.spent}
        totalCents={total ?? 0}
        todayCents={today ?? 0}
        oneOffCents={expenses.reduce((sum, expense) => sum + (expense.is_one_off ? expense.month_ars_cents : 0), 0)}
        difference={pace.difference}
        comparisonDetail={MONTH_SUMMARY.comparisonDetail}
      >
        <RepeatChips chips={chips} />
      </MonthHeader>
      <DueNotices notices={notices} />
      <ExpenseList
        expenses={expenses}
        categories={categories.data}
        filter={filter}
        onFilterChange={setFilter}
        editTo={(id) => ({ pathname: `${DAILY_EXPENSES_PATH}/${id}/edit`, search })}
        duplicateTo={(id) => ({ pathname, search: withCopy(search, "duplicate", id) })}
        footer={previousMonths}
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
