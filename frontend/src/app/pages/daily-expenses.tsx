import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Link, Outlet, useLocation } from "react-router"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"
import { ExpenseRowActions } from "@/app/pages/expense-row-actions"
import { AddCard } from "@/components/add-card"
import { ListGroup } from "@/components/list-group"
import { Button, buttonVariants } from "@/components/ui/button"
import { RECURRING_EXPENSES_PATH, spacePath, withCopy, withNew } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { expenseMonthQuery } from "@/features/expenses/api/expenses"
import { CategoryBreakdown } from "@/features/expenses/components/category-breakdown"
import { ExpenseFilters } from "@/features/expenses/components/expense-filters"
import { ExpenseRow } from "@/features/expenses/components/expense-row"
import { ListEmpty, ListError, ListLoading } from "@/features/expenses/components/list-status"
import { MonthHeader } from "@/features/expenses/components/month-header"
import { RepeatChips } from "@/features/expenses/components/repeat-chips"
import { DAILY, EXPENSE_FORM, TRANSACTIONS } from "@/features/expenses/constants"
import { categoryShares } from "@/features/expenses/utils/category-shares"
import { filterExpenses, isFiltering, NO_FILTER } from "@/features/expenses/utils/filter-expenses"
import { frequentExpenses } from "@/features/expenses/utils/frequent-expenses"
import { dayGroups } from "@/features/expenses/utils/group-by-day"
import { monthPace } from "@/features/expenses/utils/month-pace"
import { isoMonth, shiftMonth } from "@/features/expenses/utils/months"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { DueNotices } from "@/features/recurring-expenses/components/due-notice"
import { dueStatus } from "@/features/recurring-expenses/utils/due-status"
import { MethodIcon } from "@/features/payment-methods/components/method-icon"
import { useSpace } from "@/hooks/use-space"
import { formatDueDate } from "@/lib/format-due-date"
import { formatAmount } from "@/lib/money"

const MAX_CHIPS = 4
const MAX_NOTICES = 3
const MAX_CATEGORIES = 4

function MonthContent() {
  const space = useSpace()
  const { pathname, search } = useLocation()
  const canAddExpense = useCanAddExpense()
  const currentMonth = isoMonth(new Date())
  const month = useQuery(expenseMonthQuery(space, currentMonth))
  // Solo para sugerir qué repetir: si falla, se sugiere con lo de este mes
  const previous = useQuery(expenseMonthQuery(space, shiftMonth(currentMonth, -1)))
  const categories = useQuery(categoriesQuery)
  // Los vencimientos son solo de Personal. Si fallan, la lista sigue sin aviso
  const recurring = useQuery({ ...recurringExpensesQuery, enabled: space.kind === "personal" })
  const [filter, setFilter] = useState(NO_FILTER)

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
  const categoryById = new Map(categories.data.map((category) => [category.id, category]))
  const usedCategories = new Set(expenses.map((expense) => expense.category_id))
  // En un hogar los medios de los demás solo se conocen por sus gastos
  const usedMethods = new Map(
    expenses.flatMap(({ payment_method: method }) => (method ? [[method.id, method] as const] : [])),
  )
  const pace = monthPace(expenses, previous.data?.expenses ?? [])
  const breakdown = categoryShares(expenses, MAX_CATEGORIES).map((share) => ({
    id: share.categoryId ?? "others",
    name: share.categoryId === null ? DAILY.others : (categoryNames.get(share.categoryId) ?? ""),
    cents: share.cents,
    percent: share.percent,
  }))
  const visible = filterExpenses(expenses, filter, categoryNames)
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
      <MonthHeader totalCents={total} todayCents={today ?? 0} difference={pace.difference} />
      <CategoryBreakdown items={breakdown} />
      <DueNotices notices={notices} />
      <RepeatChips chips={chips} />
      <div className="@container flex flex-col gap-2">
        <ExpenseFilters
          categories={categories.data.filter((category) => usedCategories.has(category.id))}
          methods={[...usedMethods.values()]}
          value={filter}
          onChange={setFilter}
        />
        {isFiltering(filter) && (
          <p role="status" className="sr-only">
            {DAILY.results(visible.length)}
          </p>
        )}
      </div>
      {visible.length === 0 && (
        <ListEmpty title={DAILY.noResults}>
          <Button variant="outline" onClick={() => setFilter(NO_FILTER)}>
            {TRANSACTIONS.clearFilters}
          </Button>
        </ListEmpty>
      )}
      {dayGroups(visible).map((group) => (
        <ListGroup
          key={group.id}
          title={group.title}
          // Con un solo gasto el total repetiría el monto de la fila
          total={group.expenses.length > 1 ? formatAmount(group.expenses.reduce((sum, expense) => sum + expense.month_ars_cents, 0)) : undefined}
        >
          {group.expenses.map((expense) => (
            <ExpenseRow
              key={expense.id}
              expense={expense}
              category={categoryById.get(expense.category_id)}
              methodIcon={expense.payment_method && <MethodIcon method={expense.payment_method} size="xs" />}
              menu={
                <ExpenseRowActions
                  expense={expense}
                  categoryName={categoryNames.get(expense.category_id)}
                  editTo={`${spacePath(space, "expenses")}/${expense.id}/edit`}
                  menu={{ duplicateTo: { pathname, search: withCopy(search, "duplicate", expense.id) } }}
                />
              }
            />
          ))}
        </ListGroup>
      ))}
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
