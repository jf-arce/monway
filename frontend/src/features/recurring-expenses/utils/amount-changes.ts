import type { RecurringExpenseAmount } from "@/features/recurring-expenses/api/recurring-expenses"

const percentFormat = new Intl.NumberFormat("es-AR", { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" })

// Cuánto cambió cada importe respecto del anterior. Llegan del más nuevo al más viejo.
// El primero no tiene con qué compararse, y entre monedas distintas el porcentaje no dice nada
function amountChanges(amounts: readonly RecurringExpenseAmount[]) {
  return amounts.map((amount, index) => {
    const previous = amounts[index + 1]
    const change =
      previous?.currency === amount.currency
        ? percentFormat.format((amount.amount_cents - previous.amount_cents) / previous.amount_cents)
        : null
    return { ...amount, change }
  })
}

export { amountChanges }
