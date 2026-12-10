// @vitest-environment node
import { expect, test } from "vitest"
import { toMobileNumber } from "@/features/auth/utils/to-mobile-number"

test.each([
  ["+541123456789", "+5491123456789"],
  ["+543814123456", "+5493814123456"],
  ["+5491123456789", "+5491123456789"],
  ["+59899123456", "+59899123456"],
  ["+54112345", "+54112345"],
  ["", ""],
])("%s queda como %s", (phone, expected) => {
  expect(toMobileNumber(phone)).toBe(expected)
})
