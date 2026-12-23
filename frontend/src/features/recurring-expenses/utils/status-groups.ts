import { addMonths, endOfMonth, format } from "date-fns"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { dueStatus } from "@/features/recurring-expenses/utils/due-status"

const NOW_DAYS = 3

type StatusGroupId = "now" | "later" | "paid" | "next" | "beyond"

type StatusGroup = { id: StatusGroupId; expenses: RecurringExpense[] }

const ORDER: readonly StatusGroupId[] = ["now", "later", "paid", "next", "beyond"]

// Cada gasto en un solo grupo. Lo pagado este mes cuenta como pagado aunque su próximo vencimiento ya sea del mes siguiente
function groupOf(expense: RecurringExpense, today: Date): StatusGroupId {
  const monthEnd = format(endOfMonth(today), "yyyy-MM-dd")
  if (expense.next_due_on > monthEnd) {
    if (expense.paid_on) return "paid"
    const nextMonthEnd = format(endOfMonth(addMonths(today, 1)), "yyyy-MM-dd")
    return expense.next_due_on > nextMonthEnd ? "beyond" : "next"
  }
  const { kind, days } = dueStatus(expense, today)
  return kind === "debited" || days <= NOW_DAYS ? "now" : "later"
}

// Los grupos con algo, en el orden de la pantalla. Lo que vence antes va primero; lo pagado, lo último pagado primero
function statusGroups(expenses: readonly RecurringExpense[], today = new Date()): StatusGroup[] {
  const groups = new Map<StatusGroupId, RecurringExpense[]>()
  for (const expense of expenses) {
    const id = groupOf(expense, today)
    groups.set(id, [...(groups.get(id) ?? []), expense])
  }
  return ORDER.flatMap((id) => {
    const found = groups.get(id)
    if (!found) return []
    const sorted =
      id === "paid"
        ? found.toSorted((a, b) => (b.paid_on ?? "").localeCompare(a.paid_on ?? ""))
        : found.toSorted((a, b) => a.next_due_on.localeCompare(b.next_due_on))
    return [{ id, expenses: sorted }]
  })
}

export { statusGroups }
export type { StatusGroup, StatusGroupId }
