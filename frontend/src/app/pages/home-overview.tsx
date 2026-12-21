import { useQuery } from "@tanstack/react-query"
import { Link } from "react-router"
import { CARD_ROWS, CardSection } from "@/components/card-section"
import { buttonVariants } from "@/components/ui/button"
import { RECURRING_EXPENSES_PATH, spacePath } from "@/config/paths"
import { categoriesQuery } from "@/features/categories/api/categories"
import { expenseMonthQuery } from "@/features/expenses/api/expenses"
import { ExpenseRow } from "@/features/expenses/components/expense-list"
import { ListEmpty, ListError, ListLoading } from "@/features/expenses/components/list-status"
import { MonthStats } from "@/features/expenses/components/month-stats"
import { DAILY, MONTH_SUMMARY, RECENT } from "@/features/expenses/constants"
import { monthPace } from "@/features/expenses/utils/month-pace"
import { isoDay, isoMonth, shiftMonth } from "@/features/expenses/utils/months"
import { recurringExpensesQuery } from "@/features/recurring-expenses/api/recurring-expenses"
import { UpcomingDues } from "@/features/recurring-expenses/components/upcoming-dues"
import { useSpace } from "@/hooks/use-space"

const RECENT_SHOWN = 5

// Lo del mes de un vistazo: gastado, próximos vencimientos (solo Personal) y últimos gastos
function HomeOverview() {
  const space = useSpace()
  const personal = space.kind === "personal"
  const currentMonth = isoMonth(new Date())
  const month = useQuery(expenseMonthQuery(space, currentMonth))
  const previous = useQuery(expenseMonthQuery(space, shiftMonth(currentMonth, -1)))
  const categories = useQuery(categoriesQuery)
  const recurring = useQuery({ ...recurringExpensesQuery, enabled: personal })

  if (month.isPending || previous.isPending || categories.isPending || (personal && recurring.isPending)) {
    return <ListLoading />
  }
  if (!month.data || !categories.data || (personal && !recurring.data)) {
    return (
      <ListError onRetry={() => void Promise.all([month.refetch(), categories.refetch(), personal && recurring.refetch()])} />
    )
  }

  const { expenses, total_ars_cents: total, today_ars_cents: today } = month.data
  const dues = personal ? (recurring.data ?? []) : []
  if (expenses.length === 0 && dues.length === 0) {
    return <ListEmpty title={DAILY.emptyTitle} description={DAILY.emptyDescription} />
  }

  const byId = new Map(categories.data.map((category) => [category.id, category]))
  // Las cuotas de compras anteriores no son algo que se haya cargado hace poco
  const recent = expenses.filter((expense) => (expense.installment ?? 1) === 1).slice(0, RECENT_SHOWN)

  return (
    <>
      {expenses.length > 0 && (
        <section aria-label={MONTH_SUMMARY.title}>
          <MonthStats
            totalCents={total}
            todayCents={today ?? 0}
            todayCount={expenses.filter((expense) => expense.spent_on === isoDay(new Date())).length}
            difference={monthPace(expenses, previous.data?.expenses ?? []).difference}
          />
        </section>
      )}
      <div className="grid items-start gap-6 @4xl:grid-cols-[repeat(auto-fit,minmax(24rem,1fr))]">
      {dues.length > 0 && (
        <UpcomingDues
          expenses={dues}
          categoryIcons={new Map(categories.data.map((category) => [category.id, category.icon]))}
          allPath={RECURRING_EXPENSES_PATH}
        />
      )}
      {recent.length > 0 && (
        <CardSection
          id="recent-expenses"
          title={RECENT.title}
          action={
            <Link to={spacePath(space, "expenses")} className={buttonVariants({ variant: "ghost" })}>
              {RECENT.all}
            </Link>
          }
        >
          <ul className={CARD_ROWS}>
            {recent.map((expense) => (
              <ExpenseRow
                key={expense.id}
                expense={expense}
                category={byId.get(expense.category_id)}
                to={`${spacePath(space, "expenses")}/${expense.id}`}
                showDate
              />
            ))}
          </ul>
        </CardSection>
      )}
      </div>
    </>
  )
}

export { HomeOverview }
