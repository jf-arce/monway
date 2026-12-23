import { useQuery } from "@tanstack/react-query"
import { useState } from "react"
import { Outlet, useLocation, useSearchParams } from "react-router"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"
import { ExpenseList } from "@/app/pages/expense-list"
import { AddCard } from "@/components/add-card"
import { RowsSkeleton, SummarySkeleton } from "@/components/expenses-skeleton"
import type { Metric } from "@/components/summary-card"
import { MONTH_PARAM, spacePath, withCopy, withNew } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { expenseMonthQuery } from "@/features/expenses/api/expenses"
import { type BreakdownItem, CategoryBreakdown } from "@/features/expenses/components/category-breakdown"
import { ListEmpty, ListError } from "@/features/expenses/components/list-status"
import { MonthSummary } from "@/features/expenses/components/month-summary"
import { ALL_EXPENSES, DAILY, EXPENSE_FORM, MONTH_SUMMARY } from "@/features/expenses/constants"
import { categoryShares, type Share } from "@/features/expenses/utils/category-shares"
import { NO_FILTER } from "@/features/expenses/utils/filter-expenses"
import { monthPace } from "@/features/expenses/utils/month-pace"
import { isoMonth, monthFrom, shiftMonth } from "@/features/expenses/utils/months"
import { recurringExpensesQuery, recurringSummaryQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { PendingList } from "@/features/recurring-expenses/components/pending-list"
import { SUMMARY } from "@/features/recurring-expenses/constants"
import { amountsLabel } from "@/features/recurring-expenses/utils/amount-totals"
import { useSpace } from "@/hooks/use-space"
import { formatAmount } from "@/lib/money"

const MAX_CATEGORIES = 4

function MonthContent({ month }: { month: string }) {
  const space = useSpace()
  const { pathname, search } = useLocation()
  const canAddExpense = useCanAddExpense()
  const current = month === isoMonth(new Date())
  const shown = useQuery(expenseMonthQuery(space, month))
  // Solo para comparar: si falla, no hay comparación
  const previous = useQuery(expenseMonthQuery(space, shiftMonth(month, -1)))
  const categories = useQuery(categoriesQuery)
  // Lo que falta pagar es siempre del mes en curso. Si falla, no se muestra
  const pending = useQuery({ ...recurringSummaryQuery, enabled: current && space.kind === "personal" })
  const recurringList = useQuery({ ...recurringExpensesQuery, enabled: current && space.kind === "personal" })
  const [filter, setFilter] = useState(NO_FILTER)

  if (shown.isPending || previous.isPending || categories.isPending) return (
      <>
        <SummarySkeleton />
        <RowsSkeleton />
      </>
    )
  if (!shown.data || !categories.data) {
    return <ListError onRetry={() => void Promise.all([shown.refetch(), categories.refetch()])} />
  }

  const { expenses, total_ars_cents: total } = shown.data
  const { daily_ars_cents: daily, recurring_ars_cents: recurring } = shown.data
  if (expenses.length === 0) {
    if (!current) return <ListEmpty title={ALL_EXPENSES.emptyMonth} />
    return (
      <>
        {canAddExpense && <AddCard to={{ pathname, search: withNew(search, "expense") }} label={EXPENSE_FORM.newTitle} />}
        <ListEmpty title={DAILY.emptyTitle} description={DAILY.emptyDescription} />
      </>
    )
  }
  const categoryNames = new Map(categories.data.map(({ id, name }) => [id, name]))
  const toItem = ({ categoryId, cents, percent, rest }: Share): BreakdownItem => ({
    id: categoryId ?? "others",
    name: categoryId === null ? DAILY.others : (categoryNames.get(categoryId) ?? ""),
    cents,
    percent,
    rest: rest?.map(toItem),
  })
  const breakdown = categoryShares(expenses, MAX_CATEGORIES).map(toItem)
  const toggleCategory = (id: string) =>
    setFilter({
      ...filter,
      categories: filter.categories.includes(id)
        ? filter.categories.filter((category) => category !== id)
        : [...filter.categories, id],
    })

  // En un hogar no viene la separación
  const metrics: Metric[] = []
  if (daily !== null && recurring !== null) {
    metrics.push(
      { label: ALL_EXPENSES.daily, value: formatAmount(daily) },
      { label: ALL_EXPENSES.recurring, value: formatAmount(recurring) },
    )
  }
  const toPay = current ? pending.data : undefined
  if (toPay) {
    const owed = toPay.pending_ars_cents + toPay.pending_usd_cents > 0
    // Sin monto no se puede saber si falta algo
    const done = !owed && toPay.missing_amount_count === 0
    metrics.push({
      label: ALL_EXPENSES.pending,
      value: done ? ALL_EXPENSES.upToDate : amountsLabel(toPay.pending_ars_cents, toPay.pending_usd_cents),
      highlight: owed,
      done,
      expanded: !done && recurringList.data?.some((expense) => expense.pending_count > 0) && (
        <PendingList expenses={recurringList.data} />
      ),
    })
  }

  return (
    <>
      <MonthSummary
        totalCents={total}
        metrics={metrics}
        note={toPay?.missing_amount_count ? SUMMARY.missing(toPay.missing_amount_count) : undefined}
        difference={monthPace(expenses, previous.data?.expenses ?? [], new Date(), month).difference}
        comparisonDetail={current ? MONTH_SUMMARY.comparisonDetail : ALL_EXPENSES.closedComparisonDetail}
        comparisonNote={MONTH_SUMMARY.chartNote}
        breakdown={<CategoryBreakdown items={breakdown} selected={filter.categories} onToggle={toggleCategory} />}
      />
      <ExpenseList
        expenses={expenses}
        categories={categories.data}
        filter={filter}
        onFilterChange={setFilter}
        withKind={space.kind === "personal"}
        // Con el mes en la URL, al cerrar se vuelve al mismo
        editTo={(id) => ({ pathname: `${spacePath(space, "expenses")}/${id}/edit`, search })}
        duplicateTo={(id) => ({ pathname, search: withCopy(search, "duplicate", id) })}
      />
    </>
  )
}

// Todo lo gastado en un mes, de los dos tipos
function AllExpensesPage() {
  const space = useSpace()
  const [params] = useSearchParams()
  const month = monthFrom(params.get(MONTH_PARAM))

  return (
    <>
      {/* Los filtros se reinician al cambiar de mes o de espacio, porque salen de lo que hay en la lista */}
      <MonthContent key={`${spacePath(space, "expenses")}-${month}`} month={month} />
      <Outlet />
    </>
  )
}

export { AllExpensesPage }
