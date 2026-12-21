import { Repeat, ShoppingBag } from "lucide-react"

const EXPENSE_KIND_PICKER = {
  title: "¿Qué gasto querés cargar?",
  options: [
    { kind: "daily", label: "Gasto del día a día", description: "Anotá una compra o un pago que ya hiciste.", examples: "Supermercado, nafta, salidas, compras", icon: ShoppingBag, isMain: true },
    { kind: "recurring", label: "Gasto recurrente", description: "Agendá un servicio, alquiler o suscripción que se repite.", examples: "Alquiler, luz, internet, prepaga", icon: Repeat, isMain: false },
  ],
} as const

// La línea que explica cada vista de Gastos
const EXPENSE_VIEW_HINTS = {
  daily: "Las compras y los pagos que hiciste este mes.",
  recurring: "Los servicios, alquileres y suscripciones que se repiten.",
}

export { EXPENSE_KIND_PICKER, EXPENSE_VIEW_HINTS }
