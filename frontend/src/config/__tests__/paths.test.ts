// @vitest-environment node
import { expect, test } from "vitest"
import { PERSONAL, householdSpace, spacePath, switchSpacePath } from "@/config/paths"

const CASA = householdSpace("abc")

test("arma la ruta de cada espacio", () => {
  expect(spacePath(PERSONAL, "expenses")).toBe("/personal/expenses")
  expect(spacePath(CASA, "expenses")).toBe("/households/abc/expenses")
})

test.each([
  ["/personal/expenses", CASA, "/households/abc/expenses"],
  ["/personal/expenses/fixed/123", CASA, "/households/abc/expenses"],
  ["/households/abc/transactions", PERSONAL, "/personal/transactions"],
  ["/households/abc/expenses", householdSpace("xyz"), "/households/xyz/expenses"],
  ["/personal/income", CASA, "/households/abc/home"],
  ["/personal/income/invoices", CASA, "/households/abc/home"],
  ["/households/abc/more", PERSONAL, "/personal/more"],
  ["/personal", CASA, "/households/abc/home"],
  ["/households/abc/members", PERSONAL, "/personal/home"],
  ["/households/abc/members", householdSpace("xyz"), "/households/xyz/members"],
  ["/households/abc/edit", householdSpace("xyz"), "/households/xyz/home"],
  ["/personal/desconocida", CASA, "/households/abc/home"],
])("al cambiar de espacio desde %s hacia %j va a %s", (pathname, target, expected) => {
  expect(switchSpacePath(pathname, target)).toBe(expected)
})
