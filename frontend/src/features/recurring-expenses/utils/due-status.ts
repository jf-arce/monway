import { differenceInCalendarDays, parse } from "date-fns"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"

const SOON_DAYS = 7

type DueStatus = { kind: "overdue" | "today" | "debited" | "soon" | "later"; days: number }

// Cómo está el próximo pago. Un débito que ya venció no se da por pagado: se pregunta, porque pudo fallar
function dueStatus(
  { next_due_on: due, is_auto_debit: isAutoDebit }: Pick<RecurringExpense, "next_due_on" | "is_auto_debit">,
  today = new Date(),
): DueStatus {
  const days = differenceInCalendarDays(parse(due, "yyyy-MM-dd", today), today)
  if (days <= 0 && isAutoDebit) return { kind: "debited", days }
  if (days < 0) return { kind: "overdue", days }
  if (days === 0) return { kind: "today", days }
  return { kind: days <= SOON_DAYS ? "soon" : "later", days }
}

export { dueStatus }
export type { DueStatus }
