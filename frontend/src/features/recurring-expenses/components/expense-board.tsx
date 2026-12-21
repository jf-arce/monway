import { Plus } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"
import { AddCard } from "@/components/add-card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { type CardPayment, ExpenseCard } from "@/features/recurring-expenses/components/expense-card"
import { EXPENSES, SUGGESTIONS } from "@/features/recurring-expenses/constants"
import { normalizeText } from "@/lib/normalize-text"
import { scrollSideways } from "@/lib/scroll-sideways"

type ExpenseBoardProps = {
  expenses: RecurringExpense[] | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  // Los nombres e íconos llegan de afuera: una feature no importa de otra
  categoryIcons: ReadonlyMap<string, string>
  paymentMethodNames: ReadonlyMap<string, string>
  newPath: string
  suggestionPath: (suggestion: string) => string
  editPath: (expense: RecurringExpense) => string
  onDelete: (expense: RecurringExpense) => Promise<void>
  // Primeros pasos la mantiene aunque ya haya gastos: no tiene otro botón para sumar
  keepAddCard: boolean
  addLabel: string
  // Los totales del mes; sin gastos no se muestra
  summary?: ReactNode
  // Sin esto las cards no se pueden marcar como pagadas
  paymentOf?: (expense: RecurringExpense) => CardPayment
}

function ExpenseBoard({
  expenses,
  isPending,
  isError,
  onRetry,
  categoryIcons,
  paymentMethodNames,
  newPath,
  suggestionPath,
  editPath,
  onDelete,
  keepAddCard,
  addLabel,
  summary,
  paymentOf,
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
  const suggestions = SUGGESTIONS.filter((suggestion) => !taken.has(normalizeText(suggestion.name)))

  // Lo que vence antes va primero, así lo vencido queda a la vista
  const sorted = expenses.toSorted((a, b) => a.next_due_on.localeCompare(b.next_due_on))

  const suggestionRow = suggestions.length > 0 && (
        <section
          ref={scrollSideways}
          aria-label={EXPENSES.suggestions}
          className="-mx-4 overflow-x-scroll px-4 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin] @md:mx-0 @md:px-0"
        >
          <ul className="flex gap-2 pb-3">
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
  )

  return (
    <div className="@container flex flex-col gap-4">
      {expenses.length > 0 && summary}
      <p className="text-sm text-muted-foreground tabular-nums">
        {expenses.length === 0 ? EXPENSES.none : EXPENSES.count(expenses.length)}
      </p>
      {expenses.length === 0 && suggestionRow}
      <ul className="grid grid-cols-1 gap-3 @xl:grid-cols-2 @4xl:grid-cols-3">
        {(keepAddCard || expenses.length === 0) && (
          <li>
            <AddCard to={newPath} label={addLabel} className="h-full" />
          </li>
        )}
        {sorted.map((expense) => (
          <ExpenseCard
            key={expense.id}
            expense={expense}
            editTo={editPath(expense)}
            onDelete={onDelete}
            payment={paymentOf?.(expense)}
            categoryIcon={categoryIcons.get(expense.category_id)}
            paymentMethodName={expense.payment_method_id ? paymentMethodNames.get(expense.payment_method_id) : undefined}
          />
        ))}
      </ul>
      {expenses.length > 0 && suggestionRow}
    </div>
  )
}

export { ExpenseBoard }
