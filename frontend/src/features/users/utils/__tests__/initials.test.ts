// @vitest-environment node
import { expect, test } from "vitest"
import { initials } from "@/features/users/utils/initials"

test.each([
  [{ firstName: "ana", lastName: "paz", email: "x@example.com" }, "AP"],
  [{ firstName: "Ana", lastName: "", email: "x@example.com" }, "A"],
  [{ firstName: "", lastName: "", email: "x@example.com" }, "X"],
])("%o da %s", (user, expected) => {
  expect(initials(user)).toBe(expected)
})
