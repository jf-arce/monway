// @vitest-environment node
import { expect, test } from "vitest"
import type { MonthExpense } from "@/features/expenses/api/expenses"
import { categoryShares } from "@/features/expenses/utils/category-shares"

const expense = (category_id: string, month_ars_cents: number) => ({ category_id, month_ars_cents }) as MonthExpense

test("ordena de mayor a menor y junta lo que no entra en una sola", () => {
  const shares = categoryShares([expense("a", 100), expense("b", 600), expense("c", 200), expense("a", 100)], 2)

  expect(shares).toEqual([
    { categoryId: "b", cents: 600, percent: 60 },
    { categoryId: "a", cents: 200, percent: 20 },
    { categoryId: null, cents: 200, percent: 20, rest: [{ categoryId: "c", cents: 200, percent: 20 }] },
  ])
})

test("sin gastos no hay nada que repartir", () => {
  expect(categoryShares([], 4)).toEqual([])
})
