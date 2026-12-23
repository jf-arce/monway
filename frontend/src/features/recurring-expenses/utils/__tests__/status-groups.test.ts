import { expect, test } from "vitest"
import type { RecurringExpense } from "@/features/recurring-expenses/api/recurring-expenses"
import { statusGroups } from "@/features/recurring-expenses/utils/status-groups"

const TODAY = new Date(2026, 11, 14)

const expense = (name: string, changes: Partial<RecurringExpense>): RecurringExpense => ({
  id: name,
  name,
  category_id: "servicios",
  amount_kind: "fixed",
  amount_cents: 1000,
  currency: "ARS",
  frequency: "monthly",
  starts_on: "2026-01-01",
  next_due_on: "2026-12-20",
  pending_count: 1,
  is_auto_debit: false,
  payment_method_id: null,
  paid_on: null,
  image_url: null,
  ...changes,
})

const idsByGroup = (expenses: RecurringExpense[]) =>
  Object.fromEntries(statusGroups(expenses, TODAY).map((group) => [group.id, group.expenses.map((item) => item.name)]))

test("separa lo que hay que pagar ahora, lo que viene después, lo pagado, lo del mes que viene y lo de más adelante", () => {
  expect(
    idsByGroup([
      expense("vencido", { next_due_on: "2026-12-10" }),
      expense("en tres días", { next_due_on: "2026-12-17" }),
      expense("a fin de mes", { next_due_on: "2026-12-30" }),
      expense("pagado", { next_due_on: "2027-01-05", paid_on: "2026-12-05" }),
      expense("del mes que viene", { next_due_on: "2027-01-05" }),
      expense("de más adelante", { next_due_on: "2027-02-01" }),
    ]),
  ).toEqual({
    now: ["vencido", "en tres días"],
    later: ["a fin de mes"],
    paid: ["pagado"],
    next: ["del mes que viene"],
    beyond: ["de más adelante"],
  })
})

test("un débito que ya venció se pregunta en Para pagar ahora", () => {
  expect(idsByGroup([expense("débito", { next_due_on: "2026-12-12", is_auto_debit: true })])).toEqual({
    now: ["débito"],
  })
})

test("un pago de este mes con otro vencimiento en el mismo mes sigue pendiente", () => {
  expect(idsByGroup([expense("semanal", { next_due_on: "2026-12-28", paid_on: "2026-12-07" })])).toEqual({
    later: ["semanal"],
  })
})

test("ordena por vencimiento y lo pagado por la fecha del pago", () => {
  const groups = statusGroups(
    [
      expense("b", { next_due_on: "2027-01-05", paid_on: "2026-12-02" }),
      expense("a", { next_due_on: "2027-01-05", paid_on: "2026-12-09" }),
    ],
    TODAY,
  )
  expect(groups[0]?.expenses.map((item) => item.name)).toEqual(["a", "b"])
})
