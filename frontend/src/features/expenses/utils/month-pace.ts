import type { MonthExpense } from "@/features/expenses/api/expenses"
import { isoMonth } from "@/features/expenses/utils/months"

// Cuánto tiene que subir una categoría para nombrarla: respecto de sí misma y del total del mes anterior
const RISE_OF_CATEGORY = 0.25
const RISE_OF_TOTAL = 0.05
const MAX_RISES = 2

type PaceDay = { day: number; current: number | null; previous: number | null }

type Rise = { categoryId: string; cents: number }

// Lo puntual y los pagos de recurrentes caen cuando caen: comparar con ellos distorsiona el ritmo
const comparable = (expenses: readonly MonthExpense[]) =>
  expenses.filter((expense) => !expense.is_one_off && !expense.is_recurring_payment)

// Una cuota de una compra anterior pesa desde que empieza el mes
const dayOf = (expense: MonthExpense) => ((expense.installment ?? 1) > 1 ? 1 : Number(expense.spent_on.slice(8)))

const sum = (expenses: readonly MonthExpense[]) => expenses.reduce((total, expense) => total + expense.month_ars_cents, 0)

function totalsByCategory(expenses: readonly MonthExpense[]) {
  const totals = new Map<string, number>()
  for (const expense of expenses) {
    totals.set(expense.category_id, (totals.get(expense.category_id) ?? 0) + expense.month_ars_cents)
  }
  return totals
}

function cumulative(expenses: readonly MonthExpense[], days: number) {
  const perDay = Array.from({ length: days }, () => 0)
  for (const expense of expenses) {
    const index = dayOf(expense) - 1
    perDay[index] = (perDay[index] ?? 0) + expense.month_ars_cents
  }
  let total = 0
  return perDay.map((cents) => (total += cents))
}

const daysIn = (year: number, month: number) => new Date(year, month + 1, 0).getDate()

// Cómo viene el mes contra el anterior: el mes en curso a la misma altura, y uno ya cerrado completo
function monthPace(
  current: readonly MonthExpense[],
  previous: readonly MonthExpense[],
  today = new Date(),
  shown = isoMonth(today),
) {
  const closed = shown < isoMonth(today)
  const [year, month] = closed
    ? [Number(shown.slice(0, 4)), Number(shown.slice(5)) - 1]
    : [today.getFullYear(), today.getMonth()]
  const day = closed ? daysIn(year, month) : today.getDate()
  const now = comparable(current)
  const before = comparable(previous)
  const beforeToDate = closed ? before : before.filter((expense) => dayOf(expense) <= day)
  const hasPrevious = before.length > 0

  const nowLine = cumulative(now.filter((expense) => dayOf(expense) <= day), day)
  const beforeLine = hasPrevious ? cumulative(before, daysIn(year, month - 1)) : []
  const series: PaceDay[] = Array.from({ length: Math.max(daysIn(year, month), beforeLine.length) }, (_, index) => ({
    day: index + 1,
    current: nowLine[index] ?? null,
    previous: beforeLine[index] ?? null,
  }))

  const nowTotals = totalsByCategory(now)
  const beforeTotals = totalsByCategory(beforeToDate)
  const beforeSum = sum(beforeToDate)
  const rises: Rise[] =
    beforeSum === 0
      ? []
      : [...nowTotals]
          .map(([categoryId, cents]) => ({ categoryId, cents: cents - (beforeTotals.get(categoryId) ?? 0) }))
          .filter(
            ({ categoryId, cents }) =>
              cents >= beforeSum * RISE_OF_TOTAL && cents >= (beforeTotals.get(categoryId) ?? 0) * RISE_OF_CATEGORY,
          )
          .toSorted((a, b) => b.cents - a.cents)
          .slice(0, MAX_RISES)

  return { difference: hasPrevious ? sum(now) - beforeSum : null, series, rises }
}

export { monthPace }
export type { PaceDay, Rise }
