import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { EXPENSES } from "@/features/recurring-expenses/constants"
import { dueStatus } from "@/features/recurring-expenses/utils/due-status"
import { formatDueDate } from "@/lib/format-due-date"

// Cuándo vence, para las listas cortas. Un débito no se da por vencido, así que no se marca como atrasado
function dueLabel(expense: Pick<RecurringExpense, "next_due_on" | "is_auto_debit">) {
  const { days } = dueStatus(expense)
  const date = formatDueDate(expense.next_due_on)
  if (expense.is_auto_debit) {
    return { text: days < 0 ? EXPENSES.wasDebitedOn(date) : EXPENSES.debitsOn(date), overdue: false }
  }
  return { text: days < 0 ? EXPENSES.wasDue(date) : EXPENSES.dueOn(date), overdue: days < 0 }
}

export { dueLabel }
