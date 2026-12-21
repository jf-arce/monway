// Atajos para cargar lo más común: abren el diálogo con el nombre y la categoría puestos.
// Es variable lo que cambia en casi cada pago; lo que sube cada tanto es fijo
const SUGGESTIONS = [
  { name: "Alquiler", category: "vivienda", kind: "fixed" },
  { name: "Expensas", category: "vivienda", kind: "variable" },
  { name: "Luz", category: "servicios", kind: "variable" },
  { name: "Gas", category: "servicios", kind: "variable" },
  { name: "Agua", category: "servicios", kind: "variable" },
  { name: "Internet", category: "servicios", kind: "fixed" },
  { name: "Celular", category: "servicios", kind: "fixed" },
  { name: "Streaming", category: "suscripciones", kind: "fixed" },
  { name: "Prepaga", category: "salud", kind: "fixed" },
  { name: "Gimnasio", category: "salud", kind: "fixed" },
  { name: "Seguro del auto", category: "seguros", kind: "fixed" },
  { name: "Cuota del colegio", category: "educacion", kind: "fixed" },
  { name: "Cable", category: "servicios", kind: "fixed" },
  { name: "Cochera", category: "transporte", kind: "fixed" },
  { name: "Cuota del auto", category: "transporte", kind: "fixed" },
  { name: "Seguro del hogar", category: "seguros", kind: "fixed" },
  { name: "Música", category: "suscripciones", kind: "fixed" },
  { name: "Almacenamiento en la nube", category: "suscripciones", kind: "fixed" },
  { name: "Club", category: "ocio", kind: "fixed" },
  { name: "Préstamo", category: "otros", kind: "fixed" },
  { name: "ABL", category: "impuestos", kind: "variable" },
  { name: "Patente", category: "impuestos", kind: "fixed" },
  { name: "Impuesto inmobiliario", category: "impuestos", kind: "fixed" },
  { name: "Empleada doméstica", category: "otros", kind: "variable" },
  { name: "Terapia", category: "salud", kind: "variable" },
] as const

const EXPENSES = {
  title: "Gastos",
  count: (count: number) => (count === 1 ? "1 gasto" : `${count} gastos`),
  none: "Todavía no cargaste gastos",
  add: "Agregar gasto",
  suggestions: "Sugerencias",
  suggestionAria: (name: string) => `Agregar ${name}`,
  variableAmount: "Variable",
  lastAmount: (amount: string) => `Último: ${amount}`,
  nextDue: (date: string) => `Próximo pago: ${date}`,
  noPaymentMethod: "Sin medio de pago",
  autoDebit: "Se debita solo",
  edit: (name: string) => `Editar ${name}`,
  loadFailed: "No pudimos cargar tus gastos.",
  retry: "Reintentar",
}

// Lo que cambia según la pestaña: Fijos o Variables
const EXPENSE_KINDS = {
  fixed: { add: "Agregar gasto fijo", none: "Todavía no cargaste gastos fijos", namePlaceholder: "Alquiler" },
  variable: { add: "Agregar gasto variable", none: "Todavía no cargaste gastos variables", namePlaceholder: "Luz" },
}

const EXPENSE_NAME_MAX_LENGTH = 60

const EXPENSE_FORM = {
  newTitle: "Agregar gasto",
  editTitle: "Editar gasto",
  name: "Nombre",
  nameRequired: "Escribí el nombre.",
  nameTooLong: `Usá hasta ${EXPENSE_NAME_MAX_LENGTH} caracteres.`,
  category: "Categoría",
  categoryPlaceholder: "Elegí una categoría",
  categoryRequired: "Elegí una categoría.",
  amountKind: "Monto",
  fixed: "Fijo",
  variable: "Variable",
  amount: "Importe",
  lastAmount: "Último monto (opcional)",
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
  DELETE_EXPENSE,
  EXPENSE_FORM,
  EXPENSE_KINDS,
  EXPENSE_NAME_MAX_LENGTH,
  EXPENSES,
  SUGGESTIONS,
}
