import { Activity, Repeat, ShoppingBag } from "lucide-react"

const EXPENSE_KIND_PICKER = {
  title: "¿Qué gasto querés cargar?",
  options: [
    { kind: "fixed", label: "Fijo", description: "Se repite y el monto se mantiene un tiempo.", examples: "Alquiler, internet, prepaga", icon: Repeat },
    { kind: "variable", label: "Variable", description: "Se repite y el monto depende del consumo.", examples: "Luz, gas, expensas", icon: Activity },
    { kind: "daily", label: "Puntual", description: "Una compra o un pago que no se repite.", examples: "Supermercado, nafta, farmacia", icon: ShoppingBag },
  ],
} as const

// La línea que explica cada vista de Gastos
const EXPENSE_VIEW_HINTS = {
  fixed: "Cargá los pagos que se repiten con un monto estable.",
  variable: "Cargá los pagos que se repiten y cambian según el consumo.",
  daily: "Cargá las compras y los pagos que no se repiten.",
}

export { EXPENSE_KIND_PICKER, EXPENSE_VIEW_HINTS }
