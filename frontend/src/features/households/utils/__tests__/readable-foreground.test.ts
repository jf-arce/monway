// @vitest-environment node
import { expect, test } from "vitest"
import { readableForeground } from "@/features/households/utils/readable-foreground"

test.each([
  ["#FFFFFF", "#000000"],
  ["#FFEB3B", "#000000"],
  ["#3DDC84", "#000000"],
  ["#000000", "#FFFFFF"],
  ["#0C1F15", "#FFFFFF"],
  ["#1E3A8A", "#FFFFFF"],
])("sobre %s el ícono va en %s", (background, foreground) => {
  expect(readableForeground(background)).toBe(foreground)
})

test("un color inválido usa el verde por defecto", () => {
  expect(readableForeground("verde")).toBe("#000000")
})
