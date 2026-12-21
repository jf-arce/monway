import { expect, test } from "vitest"
import { dueLevel, dueStatus } from "@/features/recurring-expenses/utils/due-status"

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

test("alerta más cuanto más cerca está el vencimiento", () => {
  const level = (next_due_on: string) => dueLevel(dueStatus({ next_due_on, is_auto_debit: false }, new Date(2026, 11, 14)))

  expect(["2026-12-13", "2026-12-14", "2026-12-17", "2026-12-18", "2026-12-22"].map(level)).toEqual([
    "overdue",
    "urgent",
    "urgent",
    "near",
    "none",
  ])
})
