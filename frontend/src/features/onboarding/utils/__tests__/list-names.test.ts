import { expect, test } from "vitest"
import { listNames } from "@/features/onboarding/utils/list-names"

test.each([
  [[], ""],
  [["Visa"], "Visa"],
  [["Visa", "Efectivo"], "Visa y Efectivo"],
  [["Visa", "Efectivo", "Ualá"], "Visa, Efectivo y Ualá"],
  [["Visa", "Efectivo", "Ualá", "Brubank", "Lemon"], "Visa, Efectivo, Ualá y 2 más"],
])("%j se lista como %j", (names, expected) => {
  expect(listNames(names)).toBe(expected)
})
