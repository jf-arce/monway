import { expect, test } from "vitest"
import { amountChanges } from "@/features/recurring-expenses/utils/amount-changes"

const row = (cents: number, currency: "ARS" | "USD" = "ARS") => ({ id: "a", recorded_on: "2026-12-10", amount_cents: cents, currency })

const changes = (...amounts: ReturnType<typeof row>[]) => amountChanges(amounts).map(({ change }) => change?.replace(/\s/g, "") ?? null)

test("compara cada importe con el anterior, y el primero no tiene con cuál", () => {
  expect(changes(row(900), row(1125), row(1000))).toEqual(["-20%", "+12,5%", null])
})

test("entre monedas distintas no hay porcentaje", () => {
  expect(changes(row(100, "USD"), row(1000))).toEqual([null, null])
})
