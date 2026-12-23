import { AnimatePresence } from "motion/react"
import * as m from "motion/react-m"
import type { ReactNode } from "react"
import type { To } from "react-router"
import { ExpenseRowActions } from "@/app/pages/expense-row-actions"
import type { CategoryOption } from "@/components/category-picker"
import { ListCard, ListSection } from "@/components/list-group"
import { Button } from "@/components/ui/button"
import { motionTransition } from "@/config/motion"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { ExpenseFilters } from "@/features/expenses/components/expense-filters"
import { ExpenseRow } from "@/features/expenses/components/expense-row"
import { ListEmpty } from "@/features/expenses/components/list-status"
import { DAILY, EXPENSE_FILTERS } from "@/features/expenses/constants"
import { type ExpenseFilter, filterExpenses, isFiltering, NO_FILTER } from "@/features/expenses/utils/filter-expenses"
import { dayGroups } from "@/features/expenses/utils/group-by-day"
import { MethodIcon } from "@/features/payment-methods/components/method-icon"
import { formatAmount } from "@/lib/money"

// La fila o el día que sale se funde sin frenar un toque
const EXIT = { opacity: 0, pointerEvents: "none", transition: motionTransition.fade } as const

type ExpenseListProps = {
  expenses: readonly MonthExpense[]
  categories: readonly CategoryOption[]
  filter: ExpenseFilter
  onFilterChange: (filter: ExpenseFilter) => void
  editTo: (id: string) => To
  duplicateTo: (id: string) => To
  withKind?: boolean
  // El cierre de la lista, dentro de la card
  footer?: ReactNode
}

// El buscador con los selectores y los gastos agrupados por día
function ExpenseList({ expenses, categories, filter, onFilterChange, editTo, duplicateTo, withKind, footer }: ExpenseListProps) {
  const categoryNames = new Map(categories.map(({ id, name }) => [id, name]))
  const categoryById = new Map(categories.map((category) => [category.id, category]))
  const usedCategories = new Set(expenses.map((expense) => expense.category_id))
  // En un hogar los medios de los demás solo se conocen por sus gastos
  const usedMethods = new Map(
    expenses.flatMap(({ payment_method: method }) => (method ? [[method.id, method] as const] : [])),
  )
  const visible = filterExpenses(expenses, filter, categoryNames)
  const groups = dayGroups(visible)

  return (
    <div className="flex flex-col gap-3">
      <div className="@container flex flex-col gap-2">
        <ExpenseFilters
          categories={categories.filter((category) => usedCategories.has(category.id))}
          methods={[...usedMethods.values()]}
          value={filter}
          onChange={onFilterChange}
          withKind={withKind}
        />
        {isFiltering(filter) && (
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <p role="status" className="text-sm text-muted-foreground tabular-nums">
              {DAILY.filtered(
                DAILY.results(visible.length),
                formatAmount(visible.reduce((sum, expense) => sum + expense.month_ars_cents, 0)),
              )}
            </p>
            <Button variant="ghost" onClick={() => onFilterChange(NO_FILTER)}>
              {EXPENSE_FILTERS.clear}
            </Button>
          </div>
        )}
      </div>
      {groups.length > 0 && (
        <ListCard>
          <div className="relative divide-y">
            <AnimatePresence mode="popLayout" initial={false}>
              {groups.map((group, groupIndex) => (
                <m.div
                  key={group.id}
                  layout="position"
                  // Se mueve solo si cambia lo que tiene arriba
                  layoutDependency={groups.slice(0, groupIndex).reduce((count, previous) => count + previous.expenses.length, 0)}
                  transition={motionTransition.layout}
                  exit={EXIT}
                >
                  <ListSection
                    title={group.title}
                    // Con un solo gasto el total repetiría el monto de la fila
                    total={group.expenses.length > 1 ? formatAmount(group.expenses.reduce((sum, expense) => sum + expense.month_ars_cents, 0)) : undefined}
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      {group.expenses.map((expense, index) => (
                        <m.li
                          key={expense.id}
                          layout="position"
                          layoutDependency={index}
                          transition={motionTransition.layout}
                          exit={EXIT}
                        >
                          <ExpenseRow
                            as="div"
                            expense={expense}
                            category={categoryById.get(expense.category_id)}
                            methodIcon={expense.payment_method && <MethodIcon method={expense.payment_method} size="xs" />}
                            menu={
                              <ExpenseRowActions
                                expense={expense}
                                categoryName={categoryNames.get(expense.category_id)}
                                editTo={editTo(expense.id)}
                                duplicateTo={duplicateTo(expense.id)}
                              />
                            }
                          />
                        </m.li>
                      ))}
                    </AnimatePresence>
                  </ListSection>
                </m.div>
              ))}
            </AnimatePresence>
          </div>
          {footer && <div className="border-t">{footer}</div>}
        </ListCard>
      )}
      {groups.length === 0 && footer}
      {visible.length === 0 && <ListEmpty title={DAILY.noResults} />}
    </div>
  )
}

export { ExpenseList }
