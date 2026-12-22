import { Plus } from "lucide-react"
import { type ReactNode, useState } from "react"
import { Link } from "react-router"
import { ActionsMenu } from "@/components/actions-menu"
import { AddCard } from "@/components/add-card"
import { ListGroup } from "@/components/list-group"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import type { RowPayment } from "@/features/recurring-expenses/components/payment-actions"
import { RecurringRow } from "@/features/recurring-expenses/components/recurring-row"
import { DELETE_EXPENSE, EXPENSES, GROUPS, SUGGESTIONS } from "@/features/recurring-expenses/constants"
import { totalOf } from "@/features/recurring-expenses/utils/amount-totals"
import { statusGroups } from "@/features/recurring-expenses/utils/status-groups"
import { normalizeText } from "@/lib/normalize-text"
import { scrollSideways } from "@/lib/scroll-sideways"

type ExpenseBoardProps = {
  expenses: RecurringExpense[] | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  // Los nombres e íconos llegan de afuera: una feature no importa de otra
  categoryIcons: ReadonlyMap<string, string>
  paymentMethods: ReadonlyMap<string, { name: string; icon: ReactNode }>
  newPath: string
  suggestionPath: (suggestion: string) => string
  editPath: (expense: RecurringExpense) => string
  onDelete: (expense: RecurringExpense) => Promise<void>
  // Primeros pasos la mantiene aunque ya haya gastos: no tiene otro botón para sumar
  keepAddCard: boolean
  addLabel: string
  // Los totales del mes; sin gastos no se muestra
  summary?: ReactNode
  // Sin esto las filas no se pueden marcar como pagadas
  paymentOf?: (expense: RecurringExpense) => RowPayment
}

function ExpenseBoard({
  expenses,
  isPending,
  isError,
  onRetry,
  categoryIcons,
  paymentMethods,
  newPath,
  suggestionPath,
  editPath,
  onDelete,
  keepAddCard,
  addLabel,
  summary,
  paymentOf,
}: ExpenseBoardProps) {
  const [suggesting, setSuggesting] = useState(false)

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
  // Primeros pasos es una carga inicial y las muestra siempre; en Gastos van detrás de "Agregar otro"
  const groups = statusGroups(expenses)
  const atTop = expenses.length === 0 || keepAddCard

  return (
    <div className="@container flex flex-col gap-4">
      {expenses.length > 0 && summary}
      {expenses.length === 0 && <p className="text-sm text-muted-foreground">{EXPENSES.none}</p>}
      {atTop && suggestionRow}
      {(keepAddCard || expenses.length === 0) && <AddCard to={newPath} label={addLabel} />}
      {groups.map((group) => (
        <ListGroup
          key={group.id}
          title={GROUPS[group.id]}
          total={totalOf(group.expenses)}
          urgent={group.id === "now" && !!paymentOf}
          collapsed={group.id === "next" && groups.length > 1}
        >
          {group.expenses.map((expense) => {
            const method = expense.payment_method_id ? paymentMethods.get(expense.payment_method_id) : undefined
            return (
            <RecurringRow
              key={expense.id}
              expense={expense}
              settled={group.id === "paid"}
              categoryIcon={categoryIcons.get(expense.category_id)}
              paymentMethodName={method?.name}
              methodIcon={method?.icon}
              // Lo del mes que viene todavía no se paga
              payment={group.id === "next" ? undefined : paymentOf?.(expense)}
              menu={
                <ActionsMenu
                  name={expense.name}
                  editTo={editPath(expense)}
                  removal={{
                    title: DELETE_EXPENSE.title,
                    description: DELETE_EXPENSE.description(expense.name),
                    error: DELETE_EXPENSE.failed,
                    onConfirm: () => onDelete(expense),
                  }}
                />
              }
            />
            )
          })}
        </ListGroup>
      ))}
      {expenses.length > 0 && !keepAddCard && (
        <Button
          variant="outline"
          className="self-start"
          aria-expanded={suggesting}
          onClick={() => setSuggesting(!suggesting)}
        >
          {EXPENSES.addAnother}
        </Button>
      )}
      {!atTop && suggesting && suggestionRow}
    </div>
  )
}

export { ExpenseBoard }
