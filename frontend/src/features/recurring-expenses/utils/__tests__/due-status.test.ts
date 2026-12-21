import { expect, test } from "vitest"
import { dueStatus } from "@/features/recurring-expenses/utils/due-status"

const TODAY = new Date(2026, 11, 21, 23, 30)

test.each([
  ["2026-12-20", false, "overdue"],
  ["2026-12-21", false, "today"],
  ["2026-12-22", false, "soon"],
  ["2026-12-28", false, "soon"],
  ["2026-12-29", false, "later"],
  // Un débito vencido no se da por pagado ni por vencido: se pregunta
  ["2026-12-20", true, "debited"],
  ["2026-12-21", true, "debited"],
  ["2026-12-22", true, "soon"],
])("si vence el %s y el débito es %s, está %s", (next_due_on, is_auto_debit, kind) => {
  expect(dueStatus({ next_due_on, is_auto_debit }, TODAY).kind).toBe(kind)
})
