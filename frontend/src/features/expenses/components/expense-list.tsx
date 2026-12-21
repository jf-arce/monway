import { ChevronRight } from "lucide-react"
import { Link, type To } from "react-router"
import { CARD_ROWS, CardRow, CardSection } from "@/components/card-section"
import type { CategoryOption } from "@/components/category-picker"
import { CategoryIcon } from "@/components/category-icon"
import { IconTile } from "@/components/reui/icon-tile"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { EXPENSE_LIST } from "@/features/expenses/constants"
import { dayGroups } from "@/features/expenses/utils/group-by-day"
import { dayLabel } from "@/features/expenses/utils/months"
import { formatAmount } from "@/lib/money"

type ExpenseListProps = {
  expenses: readonly MonthExpense[]
  categories: readonly CategoryOption[]
  detailPath: (expense: MonthExpense) => To
}

type ExpenseRowProps = {
  expense: MonthExpense
  category: CategoryOption | undefined
  to: To
  // Fuera de la lista por día, cada fila dice su fecha
  showDate?: boolean
}

function ExpenseRow({ expense, category, to, showDate }: ExpenseRowProps) {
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
        <Item
          render={<Link to={to} />}
          className="flex-nowrap [a]:hover:border-primary/40 [a]:hover:bg-primary/10"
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
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </ItemActions>
        </Item>
      </CardRow>
    </li>
  )
}

// Agrupados por día. Las cuotas de compras de otros meses van al final, porque no tienen un día en este
function ExpenseList({ expenses, categories, detailPath }: ExpenseListProps) {
  const groups = dayGroups(expenses)
  const byId = new Map(categories.map((category) => [category.id, category]))

  return groups.map((group) => (
    <CardSection key={group.id} compact id={`expenses-${group.id}`} title={group.title}>
      <ul className={CARD_ROWS}>
        {group.expenses.map((expense) => (
          <ExpenseRow
            key={expense.id}
            expense={expense}
            category={byId.get(expense.category_id)}
            to={detailPath(expense)}
          />
        ))}
      </ul>
    </CardSection>
  ))
}

export { ExpenseList, ExpenseRow }
