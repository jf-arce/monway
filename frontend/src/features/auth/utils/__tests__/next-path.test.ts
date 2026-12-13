// @vitest-environment node
import { expect, test } from "vitest"
import { readNext, withNext } from "@/features/auth/utils/next-path"

const params = (value: string) => new URLSearchParams({ next: value })

test.each(["/invite/abc123", "/invite/A_b-C9", `/invite/${"x".repeat(43)}`])("acepta %s", (value) => {
  expect(readNext(params(value))).toBe(value)
})

test.each([
  "",
  "/",
  "/personal/home",
  "//evil.com",
  "https://evil.com/invite/abc",
  "/invite/",
  "/invite/abc/def",
  "/invite/abc?x=1",
  "/invite/abc#x",
  "/invite/../admin",
  "/invite/a b",
  "/invite/abc\n",
  "javascript:alert(1)",
  `/invite/${"x".repeat(129)}`,
])("rechaza %j", (value) => {
  expect(readNext(params(value))).toBeNull()
})

test("sin next devuelve null", () => {
  expect(readNext(new URLSearchParams())).toBeNull()
})

test("withNext agrega el destino codificado o deja la ruta igual", () => {
  expect(withNext("/auth/login", "/invite/abc")).toBe("/auth/login?next=%2Finvite%2Fabc")
  expect(withNext("/auth/login", null)).toBe("/auth/login")
})
