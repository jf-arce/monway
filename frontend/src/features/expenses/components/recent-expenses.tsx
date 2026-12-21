import { Link } from "react-router"
import { CARD_ROWS, CardRow, CardSection } from "@/components/card-section"
import { CategoryIcon } from "@/components/category-icon"
import type { CategoryOption } from "@/components/category-picker"
import { IconTile } from "@/components/reui/icon-tile"
import { buttonVariants } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { RECENT } from "@/features/expenses/constants"
import { dayLabel } from "@/features/expenses/utils/months"
import { formatAmount } from "@/lib/money"

type RecentExpensesProps = {
  expenses: readonly MonthExpense[]
  categories: readonly CategoryOption[]
  allPath: string
}

function RecentExpenses({ expenses, categories, allPath }: RecentExpensesProps) {
  const byId = new Map(categories.map((category) => [category.id, category]))

  return (
    <CardSection
      id="recent-expenses"
      title={RECENT.title}
      action={
        <Link to={allPath} className={buttonVariants({ variant: "ghost" })}>
          {RECENT.all}
        </Link>
      }
    >
      <ul className={CARD_ROWS}>
        {expenses.map((expense) => {
          const category = byId.get(expense.category_id)
          return (
            <li key={expense.id}>
              <CardRow>
                <Item className="flex-nowrap">
                  <ItemMedia>
                    <IconTile>
                      <CategoryIcon name={category?.icon} />
                    </IconTile>
                  </ItemMedia>
                  <ItemContent className="min-w-0 gap-0.5">
                    <ItemTitle className="max-w-full">
                      <span className="truncate">{expense.note || category?.name}</span>
                    </ItemTitle>
                    <ItemDescription className="line-clamp-2">
                      {[dayLabel(expense.spent_on), expense.note !== "" && category?.name].filter(Boolean).join(" · ")}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions className="shrink-0 font-medium tabular-nums">
                    {formatAmount(expense.month_cents, expense.currency)}
                  </ItemActions>
                </Item>
              </CardRow>
            </li>
          )
        })}
      </ul>
    </CardSection>
  )
}

export { RecentExpenses }
