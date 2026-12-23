import { Link } from "react-router"
import { CARD_ROWS, CardRow, CardSection } from "@/components/card-section"
import { CategoryIcon } from "@/components/category-icon"
import { ExpenseImage } from "@/components/expense-image"
import { IconTile } from "@/components/reui/icon-tile"
import { buttonVariants } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { DueBadge } from "@/features/recurring-expenses/components/due-badge"
import { EXPENSES, UPCOMING } from "@/features/recurring-expenses/constants"
import { dueStatus } from "@/features/recurring-expenses/utils/due-status"
import { formatDueDate } from "@/lib/format-due-date"
import { formatAmount } from "@/lib/money"

const SHOWN = 3

type UpcomingDuesProps = {
  expenses: readonly RecurringExpense[]
  categoryIcons: ReadonlyMap<string, string>
  allPath: string
}

// Los que vencen antes, con lo vencido primero
function UpcomingDues({ expenses, categoryIcons, allPath }: UpcomingDuesProps) {
  const next = expenses.toSorted((a, b) => a.next_due_on.localeCompare(b.next_due_on)).slice(0, SHOWN)

  return (
    <CardSection
      id="upcoming-dues"
      title={UPCOMING.title}
      action={
        <Link to={allPath} className={buttonVariants({ variant: "ghost" })}>
          {UPCOMING.all}
        </Link>
      }
    >
      <ul className={CARD_ROWS}>
        {next.map((expense) => {
          const status = dueStatus(expense)
          const due = formatDueDate(expense.next_due_on)
          return (
            <li key={expense.id}>
              <CardRow>
                <Item className="flex-nowrap">
                  <ItemMedia>
                    <IconTile>
                      <ExpenseImage
                        url={expense.image_url}
                        fallback={<CategoryIcon name={categoryIcons.get(expense.category_id)} />}
                      />
                    </IconTile>
                  </ItemMedia>
                  <ItemContent className="min-w-0 gap-1">
                    <ItemTitle className="max-w-full">
                      <span className="truncate">{expense.name}</span>
                    </ItemTitle>
                    <ItemDescription className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <DueBadge status={status} />
                      <span>{status.days < 0 ? EXPENSES.wasDue(due) : EXPENSES.nextDue(due)}</span>
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions className="shrink-0 font-medium tabular-nums">
                    {expense.amount_cents === null
                      ? EXPENSES.variableAmount
                      : formatAmount(expense.amount_cents, expense.currency)}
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

export { UpcomingDues }
