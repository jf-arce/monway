// @vitest-environment node
import { expect, test } from "vitest"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { filterExpenses, NO_FILTER } from "@/features/expenses/utils/filter-expenses"
import { groupByDay } from "@/features/expenses/utils/group-by-day"
import { dayLabel, monthFrom, monthLabel, shiftMonth } from "@/features/expenses/utils/months"
import { suggestedRate, sourceFor } from "@/features/expenses/utils/rates"

const TODAY = new Date(2026, 11, 7)

const expense = (id: string, changes: Partial<MonthExpense> = {}): MonthExpense => ({
  id,
  amount_cents: 1000,
  currency: "ARS",
  fx_rate: null,
  fx_source: null,
  amount_ars_cents: 1000,
  category_id: "super",
  spent_on: "2026-12-07",
  note: "",
  is_one_off: false,
  is_recurring_payment: false,
  image_url: null,
  payment_method: null,
  installments: null,
  paid_by: null,
  is_mine: true,
  can_edit: true,
  installment: null,
  month_cents: 1000,
  month_ars_cents: 1000,
  ...changes,
})

const visa = { id: "visa", kind: "credit_card", name: "Visa Galicia", provider: "", bank: "" } as const

test("agrupa por día y deja aparte las cuotas de compras anteriores", () => {
  const first = expense("a", { installment: 1, installments: 3 })
  const later = expense("c", { spent_on: "2026-09-15", installment: 4, installments: 12 })
  const { days, installments } = groupByDay([first, expense("b"), expense("d", { spent_on: "2026-12-02" }), later])

  expect(days.map((group) => [group.day, group.expenses.map(({ id }) => id)])).toEqual([
    ["2026-12-07", ["a", "b"]],
    ["2026-12-02", ["d"]],
  ])
  expect(installments).toEqual([later])
})

test("busca sin tildes en la nota, la categoría, el medio y quién pagó, y combina los filtros", () => {
  const all = [
    expense("a", { note: "Verdulería", paid_by: { id: "1", name: "Martín" } }),
    expense("b", { payment_method: visa }),
    expense("c", { category_id: "salud" }),
  ]
  const names = new Map([["super", "Supermercado"], ["salud", "Salud"]])
  const ids = (changes: Partial<typeof NO_FILTER>) =>
    filterExpenses(all, { ...NO_FILTER, ...changes }, names).map(({ id }) => id)

  expect(ids({ query: "verduleria" })).toEqual(["a"])
  expect(ids({ query: "martin super" })).toEqual(["a"])
  expect(ids({ query: "galicia" })).toEqual(["b"])
  expect(ids({ categories: ["super"] })).toEqual(["a", "b"])
  expect(ids({ categories: ["salud"], methods: ["visa"] })).toEqual([])
})

test("el mes de la URL vale solo si es válido y ya llegó", () => {
  expect(monthFrom("2026-11", TODAY)).toBe("2026-11")
  for (const invalid of [null, "", "2026-13", "2027-01", "hola"]) expect(monthFrom(invalid, TODAY)).toBe("2026-12")
})

test("cambia de mes cruzando el año y lo escribe en español", () => {
  expect(shiftMonth("2026-01", -1)).toBe("2025-12")
  expect(monthLabel("2025-12")).toBe("diciembre 2025")
})

test("los días cercanos llevan nombre propio", () => {
  expect(dayLabel("2026-12-07", TODAY)).toBe("Hoy")
  expect(dayLabel("2026-12-06", TODAY)).toBe("Ayer")
  expect(dayLabel("2026-12-04", TODAY)).toBe("Viernes 4 de diciembre")
})

test("con tarjeta de crédito sugiere el dólar tarjeta y con el resto, el oficial", () => {
  const rates = [
    { source: "oficial", date: "2026-12-07", sell: "1450" },
    { source: "tarjeta", date: "2026-12-07", sell: "1885" },
  ] as const

  expect(suggestedRate(rates, sourceFor("credit_card"))?.sell).toBe("1885")
  expect(suggestedRate(rates, sourceFor("wallet"))?.sell).toBe("1450")
  expect(suggestedRate([], sourceFor(undefined))).toBeUndefined()
})
