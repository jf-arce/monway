import { Activity, Repeat, ShoppingBag } from "lucide-react"

const EXPENSE_KIND_PICKER = {
  title: "¿Qué gasto querés cargar?",
  options: [
    { kind: "fixed", label: "Fijo", description: "Se repite con el mismo monto.", examples: "Alquiler, internet, prepaga", icon: Repeat },
    { kind: "variable", label: "Variable", description: "Se repite y el monto cambia.", examples: "Luz, gas, expensas", icon: Activity },
    { kind: "daily", label: "Diario", description: "Una compra o un pago puntual.", examples: "Supermercado, nafta, farmacia", icon: ShoppingBag },
  ],
} as const

export { EXPENSE_KIND_PICKER }
