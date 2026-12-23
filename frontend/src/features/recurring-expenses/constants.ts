// Atajos para cargar lo más común: abren el diálogo con el nombre y la categoría puestos.
// `variable` abre con el switch del monto prendido: es lo que cambia en casi cada pago, no lo que sube cada tanto
const SUGGESTIONS = [
  { name: "Alquiler", category: "vivienda", kind: "fixed" },
  { name: "Expensas", category: "vivienda", kind: "variable" },
  { name: "Luz", category: "servicios", kind: "variable" },
  { name: "Gas", category: "servicios", kind: "variable" },
  { name: "Agua", category: "servicios", kind: "variable" },
  { name: "Internet", category: "servicios", kind: "fixed" },
  { name: "Celular", category: "servicios", kind: "fixed" },
  { name: "Streaming", category: "servicios", kind: "fixed" },
  { name: "Prepaga", category: "salud", kind: "fixed" },
  { name: "Gimnasio", category: "salud", kind: "fixed" },
  { name: "Seguro del auto", category: "auto", kind: "fixed" },
  { name: "Cuota del colegio", category: "educacion", kind: "fixed" },
  { name: "Cable", category: "servicios", kind: "fixed" },
  { name: "Cochera", category: "auto", kind: "fixed" },
  { name: "Cuota del auto", category: "auto", kind: "fixed" },
  { name: "Seguro del hogar", category: "vivienda", kind: "fixed" },
  { name: "Música", category: "servicios", kind: "fixed" },
  { name: "Almacenamiento en la nube", category: "servicios", kind: "fixed" },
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
  none: "Todavía no cargaste gastos recurrentes",
  add: "Agregar gasto recurrente",
  suggestions: "Sugerencias",
  missingSomething: "¿Te falta alguno?",
  moreSuggestions: "Ver más",
  fewerSuggestions: "Ver menos",
  suggestionAria: (name: string) => `Agregar ${name}`,
  variableAmount: "Monto variable",
  lastAmount: "Último monto",
  nextDue: (date: string) => `Próximo pago: ${date}`,
  wasDue: (date: string) => `Venció el ${date}`,
  dueOn: (date: string) => `Vence el ${date}`,
  noPaymentMethod: "Sin medio de pago",
  debitsOn: (date: string) => `Se debita el ${date}`,
  wasDebitedOn: (date: string) => `Débito del ${date}`,
  paid: "Ya lo pagué",
  debited: "Sí, se debitó",
  otherAmount: "Otro monto",
  // Hay un botón igual por card: el nombre los distingue para quien no las ve
  actionAria: (action: string, name: string) => `${action}: ${name}`,
  loadFailed: "No pudimos cargar tus gastos.",
  retry: "Reintentar",
}

const EXPENSE_NAME_MAX_LENGTH = 60

const EXPENSE_FORM = {
  newTitle: "Agregar gasto recurrente",
  editTitle: "Editar gasto",
  name: "Nombre",
  namePlaceholder: "Alquiler",
  nameRequired: "Escribí el nombre.",
  nameTooLong: `Usá hasta ${EXPENSE_NAME_MAX_LENGTH} caracteres.`,
  category: "Categoría",
  categoryPlaceholder: "Elegí una categoría",
  categoryRequired: "Elegí una categoría.",
  amount: "Monto",
  variableAmount: "El monto cambia en cada pago",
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
  alreadyPaid: "Ya lo pagué",
  submitNew: "Agregar",
  submitEdit: "Guardar cambios",
  cancel: "Cancelar",
  added: "Gasto agregado",
  saved: "Cambios guardados",
  loadFailed: "No pudimos cargar los datos del gasto.",
  failed: "No pudimos guardar el gasto. Revisá los datos y probá de nuevo.",
  unexpected: "No pudimos conectarnos. Probá de nuevo en un rato.",
}

const EXPENSE_IMAGE = {
  title: "Personalizar imagen",
  buttonAria: (name: string) => `Personalizar imagen de ${name}`,
  preview: "Vista previa",
  upload: "Subir imagen",
  help: "Elegila o arrastrala. JPG, PNG o WebP de hasta 5 MB.",
  save: "Guardar",
  remove: "Quitar imagen",
  saved: "Imagen guardada",
  removed: "Imagen quitada",
  wrongType: "Subí una imagen JPG, PNG o WebP.",
  tooBig: "La imagen puede pesar hasta 5 MB.",
  unreadable: "No pudimos leer esa imagen. Probá con otra.",
  saveFailed: "No pudimos guardar la imagen. Probá de nuevo.",
  removeFailed: "No pudimos quitar la imagen. Probá de nuevo.",
}

const DUE_STATUS = {
  overdue: "Vencido",
  today: "Vence hoy",
  debited: "¿Se debitó?",
  soon: (days: number) => (days === 1 ? "Vence mañana" : `Vence en ${days} días`),
}

const PENDING = {
  payments: (count: number) => `${count} pagos`,
}

const SUMMARY = {
  title: "Resumen del mes",
  missing: (count: number) =>
    count === 1 ? "1 gasto sin monto no está sumado" : `${count} gastos sin monto no están sumados`,
  loadFailed: "No pudimos calcular el resumen del mes.",
  retry: "Reintentar",
}

const GROUPS = {
  now: "Para pagar ahora",
  later: "Más adelante este mes",
  paid: "Ya pagado",
  next: "Próximo mes",
  beyond: "Más adelante",
}

const PROGRESS = {
  label: "Pagado del mes",
  left: "Te faltan",
  done: "Pagaste todo lo de este mes",
  nothingDue: "No tenés nada por pagar este mes",
  nextPayment: "Próximo pago",
  paidOf: (paid: string, total: string) => `${paid} de ${total}`,
  paid: "Pagado",
}

const UPCOMING = {
  title: "Próximos vencimientos",
  all: "Ver recurrentes",
}

const AMOUNT_HISTORY = {
  title: "Historial de montos",
  showAll: "Ver todos",
  loadFailed: "No pudimos cargar el historial de montos.",
}

const DELETE_EXPENSE = {
  title: "Eliminar gasto",
  description: (name: string) => `Vas a eliminar "${name}". Esta acción no se puede deshacer.`,
  deleted: "Gasto eliminado",
  failed: "No pudimos eliminar el gasto. Probá de nuevo.",
}

export {
  AMOUNT_HISTORY,
  DUE_STATUS,
  DELETE_EXPENSE,
  EXPENSE_FORM,
  EXPENSE_IMAGE,
  EXPENSE_NAME_MAX_LENGTH,
  EXPENSES,
  GROUPS,
  PENDING,
  PROGRESS,
  SUGGESTIONS,
  SUMMARY,
  UPCOMING,
}
