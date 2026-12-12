// @vitest-environment node
import { expect, test } from "vitest"
import { PERSONAL, householdSpace, spacePath, switchSpacePath } from "@/config/paths"

const CASA = householdSpace("abc")

test("arma la ruta de cada espacio", () => {
  expect(spacePath(PERSONAL, "expenses")).toBe("/personal/expenses")
  expect(spacePath(CASA, "expenses")).toBe("/household/abc/expenses")
})

test.each([
  ["/personal/expenses", CASA, "/household/abc/expenses"],
  ["/personal/expenses/fixed/123", CASA, "/household/abc/expenses"],
  ["/household/abc/transactions", PERSONAL, "/personal/transactions"],
  ["/household/abc/expenses", householdSpace("xyz"), "/household/xyz/expenses"],
  ["/personal/income", CASA, "/household/abc/home"],
  ["/personal/income/invoices", CASA, "/household/abc/home"],
  ["/household/abc/more", PERSONAL, "/personal/more"],
  ["/personal", CASA, "/household/abc/home"],
  ["/personal/desconocida", CASA, "/household/abc/home"],
])("al cambiar de espacio desde %s hacia %j va a %s", (pathname, target, expected) => {
  expect(switchSpacePath(pathname, target)).toBe(expected)
})
