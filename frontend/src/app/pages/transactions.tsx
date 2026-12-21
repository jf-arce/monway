import { useQuery } from "@tanstack/react-query"
import { ChevronLeft, ChevronRight, Wallet } from "lucide-react"
import { useState } from "react"
import { Outlet, useSearchParams } from "react-router"
import { ExpenseRowActions } from "@/app/pages/expense-row-actions"
import { PageHeader } from "@/components/page-header"
import { StatCard, StatGrid } from "@/components/stat-card"
import { Button } from "@/components/ui/button"
import { spacePath } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { expenseMonthQuery } from "@/features/expenses/api/expenses"
import { ExpenseFilters } from "@/features/expenses/components/expense-filters"
import { ExpenseTable } from "@/features/expenses/components/expense-table"
import { ListEmpty, ListError, ListLoading } from "@/features/expenses/components/list-status"
import { TRANSACTIONS } from "@/features/expenses/constants"
import { filterExpenses, isFiltering, NO_FILTER } from "@/features/expenses/utils/filter-expenses"
import { isoMonth, monthFrom, monthLabel, shiftMonth } from "@/features/expenses/utils/months"
import { useSpace } from "@/hooks/use-space"
import { formatAmount } from "@/lib/money"

const MONTH_PARAM = "month"

function MonthPicker({ month, onChange }: { month: string; onChange: (month: string) => void }) {
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" aria-label={TRANSACTIONS.previousMonth} onClick={() => onChange(shiftMonth(month, -1))}>
        <ChevronLeft aria-hidden />
      </Button>
      <span aria-live="polite" className="min-w-36 text-center font-medium tabular-nums first-letter:uppercase">
        {monthLabel(month)}
      </span>
      <Button
        variant="ghost"
        size="icon"
        aria-label={TRANSACTIONS.nextMonth}
        disabled={month >= isoMonth(new Date())}
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        <ChevronRight aria-hidden />
      </Button>
    </div>
  )
}

function MonthContent({ month }: { month: string }) {
  const space = useSpace()
  const { data, isPending, refetch } = useQuery(expenseMonthQuery(space, month))
  const categories = useQuery(categoriesQuery)
  const [filter, setFilter] = useState(NO_FILTER)

  if (isPending || categories.isPending) return <ListLoading />
  if (!data || !categories.data) return <ListError onRetry={() => void Promise.all([refetch(), categories.refetch()])} />
  if (data.expenses.length === 0) return <ListEmpty title={TRANSACTIONS.emptyTitle} />

  const usedCategories = new Set(data.expenses.map((expense) => expense.category_id))
  // En un hogar los medios de los demás solo se conocen por sus gastos
  const usedMethods = new Map(
    data.expenses.flatMap(({ payment_method: method }) => (method ? [[method.id, method] as const] : [])),
  )
  const filtering = isFiltering(filter)
  const visible = filterExpenses(data.expenses, filter, new Map(categories.data.map(({ id, name }) => [id, name])))

  return (
    <>
      <ExpenseFilters
        categories={categories.data.filter((category) => usedCategories.has(category.id))}
        methods={[...usedMethods.values()]}
        value={filter}
        onChange={setFilter}
      />
      {filtering && (
        <p role="status" className="sr-only">
          {TRANSACTIONS.results(visible.length)}
        </p>
      )}
      <StatGrid>
        <StatCard
          label={filtering ? TRANSACTIONS.spentFiltered : TRANSACTIONS.spent}
          value={formatAmount(
            filtering ? visible.reduce((sum, expense) => sum + expense.month_ars_cents, 0) : data.total_ars_cents,
          )}
          detail={TRANSACTIONS.results(visible.length)}
          icon={Wallet}
          tone="primary"
        />
      </StatGrid>
      {visible.length === 0 ? (
        <ListEmpty title={TRANSACTIONS.noResults}>
          <Button variant="outline" onClick={() => setFilter(NO_FILTER)}>
            {TRANSACTIONS.clearFilters}
          </Button>
        </ListEmpty>
      ) : (
        <ExpenseTable
          expenses={visible}
          categories={categories.data}
          renderActions={(expense) => (
            <ExpenseRowActions
              expense={expense}
              categoryName={categories.data.find((category) => category.id === expense.category_id)?.name}
              // Con el mes en la URL, al cerrar se vuelve al mismo
              editTo={{
                pathname: `${spacePath(space, "transactions")}/${expense.id}/edit`,
                search: `?${new URLSearchParams({ [MONTH_PARAM]: month })}`,
              }}
            />
          )}
        />
      )}
    </>
  )
}

function TransactionsPage() {
  const space = useSpace()
  const [params, setParams] = useSearchParams()
  const month = monthFrom(params.get(MONTH_PARAM))

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <PageHeader
        className="mb-2"
        title={TRANSACTIONS.title}
        action={<MonthPicker month={month} onChange={(next) => setParams({ [MONTH_PARAM]: next }, { replace: true })} />}
      />
      {/* Los filtros se reinician al cambiar de mes o de espacio, porque salen de lo que hay en la lista */}
      <MonthContent key={`${spacePath(space, "transactions")}-${month}`} month={month} />
      <Outlet />
    </div>
  )
}

export { TransactionsPage }
