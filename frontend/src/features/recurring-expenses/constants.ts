import type { Frequency } from "@/features/recurring-expenses/api/recurring-expenses"

const FREQUENCY_LABELS: Record<Frequency, string> = {
  weekly: "Semanal",
  biweekly: "Quincenal",
  monthly: "Mensual",
  bimonthly: "Bimestral",
  quarterly: "Trimestral",
  semiannual: "Semestral",
  annual: "Anual",
}

// Atajos para cargar lo más común: abren el diálogo con el nombre y la categoría puestos
const SUGGESTIONS = [
  { name: "Alquiler", category: "vivienda" },
  { name: "Expensas", category: "vivienda" },
  { name: "Luz", category: "servicios" },
  { name: "Gas", category: "servicios" },
  { name: "Agua", category: "servicios" },
  { name: "Internet", category: "servicios" },
  { name: "Celular", category: "servicios" },
  { name: "Streaming", category: "suscripciones" },
  { name: "Prepaga", category: "salud" },
  { name: "Gimnasio", category: "salud" },
  { name: "Seguro del auto", category: "seguros" },
  { name: "Cuota del colegio", category: "educacion" },
] as const

const EXPENSES = {
  title: "Gastos",
  count: (count: number) => (count === 1 ? "1 gasto" : `${count} gastos`),
  none: "Todavía no cargaste gastos",
  add: "Agregar gasto",
  suggestions: "Sugerencias",
  suggestionAria: (name: string) => `Agregar ${name}`,
  variableAmount: "Cambia",
  nextDue: (date: string) => `Próximo pago: ${date}`,
  noPaymentMethod: "Sin medio de pago",
  autoDebit: "Se debita solo",
  edit: (name: string) => `Editar ${name}`,
  loadFailed: "No pudimos cargar tus gastos.",
  retry: "Reintentar",
}

export { EXPENSES, FREQUENCY_LABELS, SUGGESTIONS }
