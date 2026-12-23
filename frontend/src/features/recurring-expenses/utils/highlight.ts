// El gasto a señalar al llegar a Recurrentes viaja en el estado de la navegación: no es algo para guardar en la URL
const highlightState = (expenseId: string) => ({ highlight: expenseId })

function highlightedIn(state: unknown) {
  const isHighlight = typeof state === "object" && state !== null && "highlight" in state
  return isHighlight && typeof state.highlight === "string" ? state.highlight : undefined
}

export { highlightedIn, highlightState }
