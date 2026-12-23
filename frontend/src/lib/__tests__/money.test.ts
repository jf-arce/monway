import { describe, expect, it } from "vitest"
import { amountToText, formatAmount, parseAmount } from "@/lib/money"

describe("parseAmount", () => {
  it.each([
    ["420000", 42000000],
    ["420.000", 42000000],
    ["1.234,56", 123456],
    ["1234,5", 123450],
    ["1234.5", 123450],
    ["1234.56", 123456],
    ["1.234.5", 123450],
    ["0,99", 99],
    ["1.234.567", 123456700],
    [" 15 000 ", 1500000],
  ])("lee %s", (text, cents) => {
    expect(parseAmount(text)).toBe(cents)
  })

  it.each(["", "abc", "-5", "1,234,5,6", "12,345", "1.2.3", "1,999999", "99999999999999999"])(
    "rechaza %s",
    (text) => {
      expect(parseAmount(text)).toBeNull()
    }
  )
})

describe("formatAmount", () => {
  it("usa punto de miles y coma de decimales", () => {
    expect(formatAmount(42000000)).toBe("$ 420.000")
    expect(formatAmount(123456)).toBe("$ 1.234,56")
  })

  it("marca los dólares", () => {
    expect(formatAmount(1500000, "USD")).toBe("US$ 15.000")
  })

  it("da el texto del campo sin el símbolo", () => {
    expect(amountToText(123450)).toBe("1.234,50")
  })
})
