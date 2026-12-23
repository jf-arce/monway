import { Plus } from "lucide-react"
import { cn } from "cn"
import { type ReactNode, useId, useState } from "react"
import { Link } from "react-router"
import { ActionsMenu } from "@/components/actions-menu"
import { AddCard } from "@/components/add-card"
import { RowsSkeleton, SummarySkeleton } from "@/components/expenses-skeleton"
import { ListGroup } from "@/components/list-group"
import { Button } from "@/components/ui/button"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import type { RowPayment } from "@/features/recurring-expenses/components/payment-actions"
import { RecurringRow } from "@/features/recurring-expenses/components/recurring-row"
import { DELETE_EXPENSE, EXPENSES, GROUPS, SUGGESTIONS } from "@/features/recurring-expenses/constants"
import { totalOf } from "@/features/recurring-expenses/utils/amount-totals"
import { type StatusGroup, statusGroups } from "@/features/recurring-expenses/utils/status-groups"
import { normalizeText } from "@/lib/normalize-text"
import { scrollSideways } from "@/lib/scroll-sideways"

const FIRST_SUGGESTIONS = 6

const CHIP =
  "inline-flex h-(--input-button-height) items-center gap-1.5 rounded-full border px-4 text-sm outline-none transition-[color,background-color,border-color,scale] hover:border-primary/40 hover:bg-primary/10 focus-visible:border-ring pressable"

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
  // Sin esto la imagen no se edita, como en Primeros pasos
  onDelete: (expense: RecurringExpense) => Promise<void>
  // Primeros pasos la mantiene aunque ya haya gastos: no tiene otro botón para sumar
  keepAddCard: boolean
  addLabel: string
  // Los totales del mes; sin gastos no se muestra
  summary?: ReactNode
  // El gasto que se vino a buscar desde otra pantalla
  highlightedId?: string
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
  highlightedId,
  paymentOf,
}: ExpenseBoardProps) {
  const [showingAll, setShowingAll] = useState(false)
  const suggestionsId = useId()

  if (isPending) {
    return (
      <div className="flex flex-col gap-8">
        {!!summary && <SummarySkeleton />}
        <RowsSkeleton />
      </div>
    )
  }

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

  const chip = (suggestion: (typeof suggestions)[number]) => (
    <li key={suggestion.name} className="shrink-0">
      <Link to={suggestionPath(suggestion.name)} aria-label={EXPENSES.suggestionAria(suggestion.name)} className={CHIP}>
        <Plus aria-hidden className="size-4" />
        {suggestion.name}
      </Link>
    </li>
  )
  const suggestionRow = suggestions.length > 0 && (
    <section
      ref={scrollSideways}
      aria-label={EXPENSES.suggestions}
      className="-mx-4 overflow-x-scroll px-4 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin] @md:mx-0 @md:px-0"
    >
      <ul className="flex gap-2 pb-3">{suggestions.map(chip)}</ul>
    </section>
  )
  // Primeros pasos es una carga inicial y las muestra todas arriba; en Gastos van al final, de a pocas
  const groups = statusGroups(expenses)
  const atTop = expenses.length === 0 || keepAddCard
  const suggestionBlock = suggestions.length > 0 && (
    <section aria-label={EXPENSES.missingSomething} className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-medium">{EXPENSES.missingSomething}</h2>
      <ul id={suggestionsId} className="flex flex-wrap gap-2">
        {(showingAll ? suggestions : suggestions.slice(0, FIRST_SUGGESTIONS)).map(chip)}
        {suggestions.length > FIRST_SUGGESTIONS && (
          <li>
            <Button
              variant="ghost"
              className="rounded-full"
              aria-expanded={showingAll}
              aria-controls={suggestionsId}
              onClick={() => setShowingAll(!showingAll)}
            >
              {showingAll ? EXPENSES.fewerSuggestions : EXPENSES.moreSuggestions}
            </Button>
          </li>
        )}
      </ul>
    </section>
  )

  const pending = groups.filter((group) => group.id !== "paid")
  const paid = groups.find((group) => group.id === "paid")
  const twoColumns = !!paid && pending.length > 0
  const groupList = (group: StatusGroup) => (
    <ListGroup
      key={group.id}
      title={GROUPS[group.id]}
      // Con un solo gasto repetiría el monto, y de los meses que vienen no suma lo ya pagado
      total={
        group.expenses.length > 1 && group.id !== "next" && group.id !== "beyond" ? totalOf(group.expenses) : undefined
      }
      urgent={group.id === "now" && !!paymentOf}
    >
      {group.expenses.map((expense) => {
        const method = expense.payment_method_id ? paymentMethods.get(expense.payment_method_id) : undefined
        return (
        <RecurringRow
          key={expense.id}
          expense={expense}
          highlighted={expense.id === highlightedId}
          settled={group.id === "paid"}
          categoryIcon={categoryIcons.get(expense.category_id)}
          paymentMethodName={method?.name}
          methodIcon={method?.icon}
          // Lo de los meses que vienen todavía no se paga
          payment={group.id === "next" || group.id === "beyond" ? undefined : paymentOf?.(expense)}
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
  )

  return (
    <div className="@container flex flex-col gap-8">
      {expenses.length > 0 && summary}
      {expenses.length === 0 && <p className="text-sm text-muted-foreground">{EXPENSES.none}</p>}
      {atTop && suggestionRow}
      {(keepAddCard || expenses.length === 0) && <AddCard to={newPath} label={addLabel} />}
      {groups.length > 0 && (
        // Lo pagado va al lado solo si hay de los dos y entra sin apretar las filas
        <div className={cn("grid items-start gap-8", twoColumns && "@5xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] @5xl:gap-6")}>
          {pending.length > 0 && <div className="flex flex-col gap-8">{pending.map(groupList)}</div>}
          {paid && groupList(paid)}
        </div>
      )}
      {!atTop && suggestionBlock}
    </div>
  )
}

export { ExpenseBoard }
