import { cn } from "cn"
import { ChevronRight } from "lucide-react"
import type { ReactNode } from "react"
import { Link, type To } from "react-router"
import { CARD_ROWS, CardRow, CardSection } from "@/components/card-section"
import type { CategoryOption } from "@/components/category-picker"
import { CategoryIcon } from "@/components/category-icon"
import { IconTile } from "@/components/reui/icon-tile"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { EXPENSE_LIST } from "@/features/expenses/constants"
import { groupByDay } from "@/features/expenses/utils/group-by-day"
import { dayLabel } from "@/features/expenses/utils/months"
import { formatAmount } from "@/lib/money"

type ExpenseListProps = {
  expenses: readonly MonthExpense[]
  categories: readonly CategoryOption[]
  detailPath: (expense: MonthExpense) => To
  // El menú de cada fila. Puede venir vacío en las que no se pueden cambiar. Sin esto la fila lleva una flecha
  renderActions?: (expense: MonthExpense) => ReactNode
  // El total de cada día junto a su título
  showDayTotals?: boolean
}

type ExpenseRowProps = {
  expense: MonthExpense
  category: CategoryOption | undefined
  to: To
  renderActions?: ExpenseListProps["renderActions"]
  // Fuera de la lista por día, cada fila dice su fecha
  showDate?: boolean
}

function ExpenseRow({ expense, category, to, renderActions, showDate }: ExpenseRowProps) {
  const title = expense.note || category?.name
  const details = [
    showDate && dayLabel(expense.spent_on),
    expense.note !== "" && category?.name,
    expense.installment !== null &&
      expense.installments !== null &&
      EXPENSE_LIST.installment(expense.installment, expense.installments),
    expense.payment_method?.name,
    expense.paid_by && EXPENSE_LIST.paidBy(expense.paid_by.name),
  ].filter(Boolean)

  return (
    <li>
      <CardRow>
        {/* El menú va encima del enlace y no adentro: un botón no puede ir dentro de otro control */}
        <div className="relative">
        <Item
          render={<Link to={to} />}
          className={cn("flex-nowrap [a]:hover:border-primary/40 [a]:hover:bg-primary/10", renderActions && "pr-14")}
        >
          <ItemMedia>
            <IconTile>
              <CategoryIcon name={category?.icon} />
            </IconTile>
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="max-w-full">
              <span className="truncate">{title}</span>
            </ItemTitle>
            {details.length > 0 && <ItemDescription className="line-clamp-2">{details.join(" · ")}</ItemDescription>}
          </ItemContent>
          <ItemActions className="shrink-0">
            <div className="text-right leading-5 tabular-nums">
              <p className="font-medium">{formatAmount(expense.month_cents, expense.currency)}</p>
              {expense.currency === "USD" && (
                <p className="text-xs text-muted-foreground">{formatAmount(expense.month_ars_cents)}</p>
              )}
            </div>
            {!renderActions && <ChevronRight className="size-4 text-muted-foreground" aria-hidden />}
          </ItemActions>
        </Item>
          <div className="absolute inset-y-0 right-1 flex items-center">{renderActions?.(expense)}</div>
        </div>
      </CardRow>
    </li>
  )
}

// Agrupados por día. Las cuotas de compras de otros meses van al final, porque no tienen un día en este
function ExpenseList({ expenses, categories, detailPath, renderActions, showDayTotals }: ExpenseListProps) {
  const { days, installments } = groupByDay(expenses)
  const groups = [
    ...days.map((group) => ({ id: group.day, title: dayLabel(group.day), expenses: group.expenses })),
    ...(installments.length > 0
      ? [{ id: "installments", title: EXPENSE_LIST.installmentsGroup, expenses: installments }]
      : []),
  ]
  const byId = new Map(categories.map((category) => [category.id, category]))

  return groups.map((group) => (
    <CardSection
      key={group.id}
      compact
      id={`expenses-${group.id}`}
      title={group.title}
      action={
        showDayTotals && (
          <span className="text-sm text-muted-foreground tabular-nums">
            {formatAmount(group.expenses.reduce((total, expense) => total + expense.month_ars_cents, 0))}
          </span>
        )
      }
    >
      <ul className={CARD_ROWS}>
        {group.expenses.map((expense) => (
          <ExpenseRow
            key={expense.id}
            expense={expense}
            category={byId.get(expense.category_id)}
            to={detailPath(expense)}
            renderActions={renderActions}
          />
        ))}
      </ul>
    </CardSection>
  ))
}

export { ExpenseList, ExpenseRow }
