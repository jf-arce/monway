import type { FxRate, FxSource } from "@/features/expenses/api/expenses"
import { CREDIT_CARD } from "@/features/expenses/constants"
import { amountToText } from "@/lib/money"

// La API devuelve la cotización como texto con 4 decimales; en pantalla se usa con 2
const rateToText = (rate: string) => amountToText(Math.round(Number(rate) * 100))

// Con tarjeta de crédito se paga al dólar tarjeta y con los demás medios, al oficial
const sourceFor = (methodKind: string | undefined): FxSource => (methodKind === CREDIT_CARD ? "tarjeta" : "oficial")

function suggestedRate(rates: readonly FxRate[] | undefined, source: FxSource) {
  return rates?.find((rate) => rate.source === source)
}

export { rateToText, sourceFor, suggestedRate }
