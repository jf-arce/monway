// @vitest-environment node
import { expect, test } from "vitest"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { monthPace } from "@/features/expenses/utils/month-pace"

const spent = (spent_on: string, cents: number, extra: Partial<MonthExpense> = {}): MonthExpense => ({
  id: `${spent_on}-${cents}`,
  amount_cents: cents,
  currency: "ARS",
  fx_rate: null,
  fx_source: null,
  amount_ars_cents: cents,
  category_id: "super",
  spent_on,
  note: "",
  payment_method: null,
  installments: null,
  paid_by: null,
  is_one_off: false,
  is_recurring_payment: false,
  image_url: null,
  is_mine: true,
  can_edit: true,
  installment: null,
  month_cents: cents,
  month_ars_cents: cents,
  ...extra,
})

const today = new Date(2026, 11, 10)

test("compara a la misma altura, sin lo puntual ni los pagos de recurrentes", () => {
  const pace = monthPace(
    [spent("2026-12-02", 500), spent("2026-12-03", 9000, { is_one_off: true })],
    [spent("2026-11-05", 300), spent("2026-11-06", 7000, { is_recurring_payment: true }), spent("2026-11-20", 1000)],
    today,
  )

  expect(pace.difference).toBe(200)
  expect(pace.series[9]).toEqual({ day: 10, current: 500, previous: 300 })
  expect(pace.series[19]).toEqual({ day: 20, current: null, previous: 1300 })
})

test("una cuota de una compra anterior cuenta desde el primer día", () => {
  const installment = spent("2026-09-25", 100, { installment: 3, installments: 6 })

  expect(monthPace([installment], [installment], today).series[0]).toEqual({ day: 1, current: 100, previous: 100 })
})

test("sin mes anterior no hay comparación ni categorías que subieron", () => {
  const pace = monthPace([spent("2026-12-02", 500)], [], today)

  expect(pace.difference).toBeNull()
  expect(pace.rises).toEqual([])
  expect(pace.series[1]?.previous).toBeNull()
})

test("nombra hasta dos categorías que subieron fuerte", () => {
  const of = (category_id: string, day: string, cents: number) => spent(day, cents, { category_id })
  const pace = monthPace(
    [of("super", "2026-12-02", 10500), of("ocio", "2026-12-03", 4000), of("salud", "2026-12-04", 3000), of("otros", "2026-12-05", 2000)],
    [of("super", "2026-11-02", 10000), of("ocio", "2026-11-03", 1000), of("salud", "2026-11-04", 1000), of("otros", "2026-11-05", 1000)],
    today,
  )

  expect(pace.rises).toEqual([
    { categoryId: "ocio", cents: 3000 },
    { categoryId: "salud", cents: 2000 },
  ])
})

test("un mes cerrado se compara completo, aunque el anterior tenga más días", () => {
  const pace = monthPace(
    [spent("2026-11-30", 500)],
    [spent("2026-10-31", 300)],
    today,
    "2026-11",
  )

  expect(pace.difference).toBe(200)
  expect(pace.series[29]).toEqual({ day: 30, current: 500, previous: 0 })
})
