// @vitest-environment node
import { expect, test } from "vitest"
import { formatDueDate } from "@/lib/format-due-date"

const TODAY = new Date(2026, 11, 22, 23, 30)

test.each([
  ["2027-01-16", "16 ene"],
  ["2027-06-21", "21 jun"],
  ["2027-06-22", "22 jun 2027"],
  ["2026-06-22", "22 jun 2026"],
  ["2026-07-01", "1 jul"],
])("%s se lee %s: el año va solo a 6 meses o más", (day, expected) => {
  expect(formatDueDate(day, TODAY)).toBe(expected)
})
