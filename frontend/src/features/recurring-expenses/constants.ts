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

const EXPENSE_NAME_MAX_LENGTH = 60

const FREQUENCIES = [
  "weekly",
  "biweekly",
  "monthly",
  "bimonthly",
  "quarterly",
  "semiannual",
  "annual",
] as const satisfies readonly Frequency[]

const CURRENCY_LABELS = { ARS: "Pesos", USD: "Dólares" } as const

const EXPENSE_FORM = {
  newTitle: "Agregar gasto",
  editTitle: "Editar gasto",
  name: "Nombre",
  namePlaceholder: "Alquiler",
  nameRequired: "Escribí el nombre.",
  nameTooLong: `Usá hasta ${EXPENSE_NAME_MAX_LENGTH} caracteres.`,
  category: "Categoría",
  categoryPlaceholder: "Elegí una categoría",
  categoryRequired: "Elegí una categoría.",
  amountKind: "Monto",
  fixed: "Siempre igual",
  variable: "Cambia",
  variableHelp: "Lo cargás cada vez que lo pagás.",
  amount: "Importe",
  amountInvalid: "Escribí un importe mayor que 0, por ejemplo 420.000 o 1.500,50.",
  currency: "Moneda",
  frequency: "Frecuencia",
  startsOn: "Próximo pago",
  startsOnPlaceholder: "Elegí una fecha",
  startsOnRequired: "Elegí la fecha del próximo pago.",
  paymentMethod: "Medio de pago",
  noPaymentMethod: "Sin medio de pago",
  addPaymentMethod: "Agregar medio",
  addPaymentMethodTitle: "Agregar medio de pago",
  autoDebit: "Se debita solo",
  submitNew: "Agregar",
  submitEdit: "Guardar cambios",
  cancel: "Cancelar",
  added: "Gasto agregado",
  saved: "Cambios guardados",
  loadFailed: "No pudimos cargar los datos del gasto.",
  failed: "No pudimos guardar el gasto. Revisá los datos y probá de nuevo.",
  unexpected: "No pudimos conectarnos. Probá de nuevo en un rato.",
}

const DELETE_EXPENSE = {
  action: "Eliminar",
  title: "Eliminar gasto",
  description: (name: string) => `Vas a eliminar "${name}". Esta acción no se puede deshacer.`,
  confirm: "Eliminar",
  cancel: "Cancelar",
  deleted: "Gasto eliminado",
  failed: "No pudimos eliminar el gasto. Probá de nuevo.",
}

export {
  CURRENCY_LABELS,
  DELETE_EXPENSE,
  EXPENSE_FORM,
  EXPENSE_NAME_MAX_LENGTH,
  EXPENSES,
  FREQUENCIES,
  FREQUENCY_LABELS,
  SUGGESTIONS,
}
