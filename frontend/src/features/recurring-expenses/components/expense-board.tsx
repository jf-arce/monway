import { Plus } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { AmountKind, RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { ExpenseCard } from "@/features/recurring-expenses/components/expense-card"
import { EXPENSE_KINDS, EXPENSES, SUGGESTIONS } from "@/features/recurring-expenses/constants"
import { normalizeText } from "@/lib/normalize-text"

type ExpenseBoardProps = {
  expenses: RecurringExpense[] | undefined
  // Sin tipo muestra los dos, como en Primeros pasos
  kind?: AmountKind
  isPending: boolean
  isError: boolean
  onRetry: () => void
  // Los nombres e íconos llegan de afuera: una feature no importa de otra
  categoryIcons: ReadonlyMap<string, string>
  paymentMethodNames: ReadonlyMap<string, string>
  newPath: string
  suggestionPath: (suggestion: string) => string
  editPath: (expense: RecurringExpense) => string
}

function ExpenseBoard({
  expenses,
  kind,
  isPending,
  isError,
  onRetry,
  categoryIcons,
  paymentMethodNames,
  newPath,
  suggestionPath,
  editPath,
}: ExpenseBoardProps) {
  if (isPending) return <Skeleton className="h-64 rounded-xl" aria-busy />

  if (isError || !expenses) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert">{EXPENSES.loadFailed}</p>
        <Button variant="outline" onClick={onRetry}>
          {EXPENSES.retry}
        </Button>
      </div>
    )
  }

  const taken = new Set(expenses.map((expense) => normalizeText(expense.name)))
  const suggestions = SUGGESTIONS.filter(
    (suggestion) => (!kind || suggestion.kind === kind) && !taken.has(normalizeText(suggestion.name)),
  )
  const shown = kind ? expenses.filter((expense) => expense.amount_kind === kind) : expenses
  const text = kind ? EXPENSE_KINDS[kind] : EXPENSES

  return (
    <div className="@container flex flex-col gap-4">
      <p className="text-sm text-muted-foreground tabular-nums">
        {shown.length === 0 ? text.none : EXPENSES.count(shown.length)}
      </p>
      {suggestions.length > 0 && (
        <section aria-label={EXPENSES.suggestions} className="-mx-4 overflow-x-auto px-4 @md:mx-0 @md:overflow-visible @md:px-0">
          <ul className="flex gap-2 @md:flex-wrap">
            {suggestions.map((suggestion) => (
              <li key={suggestion.name} className="shrink-0">
                <Link
                  to={suggestionPath(suggestion.name)}
                  aria-label={EXPENSES.suggestionAria(suggestion.name)}
                  className="inline-flex h-(--input-button-height) items-center gap-1.5 rounded-full border px-4 text-sm outline-none transition-colors hover:bg-muted focus-visible:border-ring"
                >
                  <Plus aria-hidden className="size-4" />
                  {suggestion.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ul className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">
        <li>
          <Link
            to={newPath}
            className="flex h-full min-h-28 items-center justify-center gap-2 rounded-xl border border-dashed p-4 text-sm font-medium outline-none transition-colors hover:bg-muted/50 focus-visible:border-ring"
          >
            <Plus aria-hidden className="size-4" />
            {text.add}
          </Link>
        </li>
        {shown.map((expense) => (
          <ExpenseCard
            key={expense.id}
            expense={expense}
            to={editPath(expense)}
            categoryIcon={categoryIcons.get(expense.category_id)}
            paymentMethodName={expense.payment_method_id ? paymentMethodNames.get(expense.payment_method_id) : undefined}
          />
        ))}
      </ul>
    </div>
  )
}

export { ExpenseBoard }
