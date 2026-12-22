import type { To } from "react-router"
import { ExpenseRowActions } from "@/app/pages/expense-row-actions"
import type { CategoryOption } from "@/components/category-picker"
import { ListGroup } from "@/components/list-group"
import { Button } from "@/components/ui/button"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { ExpenseFilters } from "@/features/expenses/components/expense-filters"
import { ExpenseRow } from "@/features/expenses/components/expense-row"
import { ListEmpty } from "@/features/expenses/components/list-status"
import { DAILY, TRANSACTIONS } from "@/features/expenses/constants"
import { type ExpenseFilter, filterExpenses, isFiltering, NO_FILTER } from "@/features/expenses/utils/filter-expenses"
import { dayGroups } from "@/features/expenses/utils/group-by-day"
import { MethodIcon } from "@/features/payment-methods/components/method-icon"
import { formatAmount } from "@/lib/money"

type ExpenseListProps = {
  expenses: readonly MonthExpense[]
  categories: readonly CategoryOption[]
  filter: ExpenseFilter
  onFilterChange: (filter: ExpenseFilter) => void
  editTo: (id: string) => To
  duplicateTo: (id: string) => To
  withKind?: boolean
}

// El buscador con los selectores y los gastos agrupados por día
function ExpenseList({ expenses, categories, filter, onFilterChange, editTo, duplicateTo, withKind }: ExpenseListProps) {
  const categoryNames = new Map(categories.map(({ id, name }) => [id, name]))
  const categoryById = new Map(categories.map((category) => [category.id, category]))
  const usedCategories = new Set(expenses.map((expense) => expense.category_id))
  // En un hogar los medios de los demás solo se conocen por sus gastos
  const usedMethods = new Map(
    expenses.flatMap(({ payment_method: method }) => (method ? [[method.id, method] as const] : [])),
  )
  const visible = filterExpenses(expenses, filter, categoryNames)

  return (
    <>
      <div className="@container flex flex-col gap-2">
        <ExpenseFilters
          categories={categories.filter((category) => usedCategories.has(category.id))}
          methods={[...usedMethods.values()]}
          value={filter}
          onChange={onFilterChange}
          withKind={withKind}
        />
        {isFiltering(filter) && (
          <p role="status" className="text-sm text-muted-foreground tabular-nums">
            {DAILY.filtered(
              DAILY.results(visible.length),
              formatAmount(visible.reduce((sum, expense) => sum + expense.month_ars_cents, 0)),
            )}
          </p>
        )}
      </div>
      {visible.length === 0 && (
        <ListEmpty title={DAILY.noResults}>
          <Button variant="outline" onClick={() => onFilterChange(NO_FILTER)}>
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
                  editTo={editTo(expense.id)}
                  menu={{ duplicateTo: duplicateTo(expense.id) }}
                />
              }
            />
          ))}
        </ListGroup>
      ))}
    </>
  )
}

export { ExpenseList }
