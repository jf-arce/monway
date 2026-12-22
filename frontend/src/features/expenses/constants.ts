import type { FxSource } from "@/features/expenses/api/expenses"

const EXPENSE_NOTE_MAX_LENGTH = 120
const MAX_INSTALLMENTS = 60
const CREDIT_CARD = "credit_card"

// Alcanza para arrepentirse: el aviso común se va en 4 segundos
const UNDO_TOAST_MS = 8000

const FX_SOURCE_LABELS: Record<FxSource, string> = { oficial: "Oficial", tarjeta: "Tarjeta", manual: "Manual" }

const installmentsLabel = (count: number, amount: string) => `${count} cuotas de ${amount}`

const EXPENSE_FORM = {
  newTitle: "Cargar gasto",
  newDailyTitle: "Cargar gasto del día a día",
  editTitle: "Editar gasto",
  amount: "Monto",
  amountInvalid: "Escribí un importe mayor que 0, por ejemplo 12.500 o 1.500,50.",
  currency: "Moneda",
  fxRate: "Cotización",
  fxRateInvalid: "Escribí la cotización del dólar, por ejemplo 1.450.",
  fxRateMissing: "No tenemos la cotización de ese día. Escribila a mano.",
  fxRateHelp: (source: string, day?: string) => (day ? `${source}, del ${day}` : source),
  inPesos: (amount: string) => `Son ${amount}`,
  category: "Categoría",
  categoryRequired: "Elegí una categoría.",
  paidBy: "Quién pagó",
  paymentMethod: "Medio de pago",
  paymentMethodShared: "Los demás miembros del hogar lo van a ver.",
  noPaymentMethod: "Sin medio de pago",
  addPaymentMethod: "Agregar medio",
  installments: "Cuotas",
  installmentsInvalid: `Escribí un número del 1 al ${MAX_INSTALLMENTS}.`,
  spentOn: "Fecha",
  note: "Nota (opcional)",
  notePlaceholder: "Ej: Compras de la semana",
  noteTooLong: `Usá hasta ${EXPENSE_NOTE_MAX_LENGTH} caracteres.`,
  noteFullNumber: "No escribas el número completo de una tarjeta.",
  oneOff: "Es un gasto puntual",
  oneOffHelp: "Activá esto para compras aisladas o imprevistos fuera de tu rutina mensual.",
  submitNew: "Guardar gasto",
  submitEdit: "Guardar cambios",
  cancel: "Cancelar",
  savedIn: (space: string) => `Guardado en ${space}`,
  undo: "Deshacer",
  undone: "Gasto eliminado",
  undoFailed: "No pudimos deshacerlo. Eliminá el gasto desde Movimientos.",
  saved: "Cambios guardados",
  loadFailed: "No pudimos cargar los datos del gasto.",
  failed: "No pudimos guardar el gasto. Revisá los datos y probá de nuevo.",
  alreadyPaid: "Ese pago ya estaba marcado. Cerrá y fijate en Recurrentes.",
  forbidden: "No tenés permiso para cambiar este gasto.",
  unexpected: "No pudimos conectarnos. Probá de nuevo en un rato.",
}

const EXPENSE_LIST = {
  loadFailed: "No pudimos cargar los gastos.",
  retry: "Reintentar",
  installmentsGroup: "Cuotas de compras anteriores",
  installment: (number: number, count: number) => `Cuota ${number} de ${count}`,
  paidBy: (name: string) => `Pagó ${name}`,
  today: "Hoy",
  yesterday: "Ayer",
}

const ALL_EXPENSES = {
  spentIn: (month: string) => `Gastado en ${month}`,
  split: (daily: string, recurring: string) => `Día a día ${daily} · Recurrentes ${recurring}`,
  closedComparisonDetail: "que el mes anterior",
  emptyMonth: "No hay gastos en este mes",
}

const DAILY = {
  all: "Todos",
  daily: "Día a día",
  recurring: "Recurrentes",
  views: "Vista de gastos",
  previousMonths: "Ver meses anteriores",
  emptyTitle: "Todavía no cargaste gastos este mes",
  emptyDescription: "Los que cargues aparecen acá, agrupados por día.",
  spent: "Gastado del día a día",
  today: "Hoy",
  byCategory: "En qué se fue",
  others: "Otras",
  repeatTitle: "Repetir",
  repeatAria: (name: string) => `Repetir ${name}`,
  duplicate: "Duplicar",
  noResults: "No hay gastos que coincidan",
  results: (count: number) => (count === 1 ? "1 gasto" : `${count} gastos`),
  filtered: (results: string, amount: string) => `${results} · ${amount}`,
  due: {
    today: (name: string) => `${name} vence hoy`,
    overdue: (name: string, date: string) => `${name} venció el ${date}`,
  },
  payDue: (name: string) => `Ya lo pagué: ${name}`,
  payDueLabel: "Ya lo pagué",
}

const MONTH_SUMMARY = {
  title: "Resumen del mes",
  spent: "Gastado este mes",
  today: "Hoy",
  todayCount: (count: number) => (count === 0 ? "Sin gastos" : count === 1 ? "1 gasto" : `${count} gastos`),
  comparison: "Contra el mes pasado",
  more: (amount: string) => `${amount} más`,
  less: (amount: string) => `${amount} menos`,
  same: "Igual",
  comparisonDetail: "que el mes pasado a esta altura",
  chart: "Gastado acumulado por día",
  chartNote: "Sin gastos puntuales ni recurrentes",
  chartNoteCompared: "Mes pasado en gris. Sin gastos puntuales ni recurrentes",
  thisMonth: "Este mes",
  lastMonth: "Mes pasado",
  day: (day: number) => `Día ${day}`,
  noData: "Sin datos",
}
const EXPENSE_TABLE = {
  caption: "Gastos del mes",
  concept: "Concepto",
  category: "Categoría",
  method: "Medio de pago",
  amount: "Monto",
  actions: "Acciones",
  oneOff: "Puntual",
  recurring: "Recurrente",
  bought: (date: string) => `Compra del ${date}`,
  total: (amount: string) => `Total ${amount}`,
  fxRate: (rate: string, source: string) => `a ${rate} · ${source}`,
}

const RECENT = {
  title: "Últimos gastos",
  all: "Ver todos",
}

const TRANSACTIONS = {
  title: "Movimientos",
  spent: "Salió",
  spentFiltered: "Salió (con filtros)",
  previousMonth: "Mes anterior",
  nextMonth: "Mes siguiente",
  emptyTitle: "No hay movimientos en este mes",
  noResults: "No hay movimientos que coincidan",
  clearFilters: "Limpiar filtros",
  results: (count: number) => (count === 1 ? "1 movimiento" : `${count} movimientos`),
  searchLabel: "Buscar movimientos",
  searchPlaceholder: "Buscar",
  categoriesLabel: "Filtrar por categoría",
  allCategories: "Todas las categorías",
  manyCategories: (count: number) => `${count} categorías`,
  methodsLabel: "Filtrar por medio de pago",
  allMethods: "Todos los medios",
  manyMethods: (count: number) => `${count} medios`,
  kindsLabel: "Filtrar por tipo",
  allKinds: "Todos los tipos",
  manyKinds: (count: number) => `${count} tipos`,
}

const RECURRING_PAYMENT = {
  title: "Ya lo pagué",
  description: (name: string, due: string) => `${name}, vencimiento del ${due}.`,
  submit: "Confirmar pago",
  saved: (name: string) => `Pago de ${name} guardado`,
  undo: "Deshacer",
  undone: "El pago volvió a quedar pendiente",
  undoFailed: "No pudimos deshacerlo. Eliminá el gasto desde Movimientos.",
  debitFailed: "No pudimos guardar el pago. Probá con Otro monto.",
  addedButNotPaid: "Lo agendamos, pero no pudimos marcarlo como pagado. Hacelo desde Recurrentes.",
}

const DELETE_EXPENSE = {
  title: "Eliminar gasto",
  description: (name: string, amount: string) => `Vas a eliminar "${name}" de ${amount}. Esta acción no se puede deshacer.`,
  recurringPayment: "Si es el último pago de un gasto recurrente, vuelve a quedar pendiente.",
  deleted: "Gasto eliminado",
  failed: "No pudimos eliminar el gasto. Probá de nuevo.",
}

const MOVE_EXPENSE = {
  title: "Pasar a Hogar",
  household: "Hogar",
  description: "Deja de contar en Personal y lo ven todos los miembros. No se puede volver atrás.",
  methodWarning: (name: string) => `También van a ver el medio de pago: ${name}.`,
  submit: (name: string) => `Pasar a ${name}`,
  cancel: "Cancelar",
  moved: (name: string) => `Ahora está en ${name}`,
  failed: "No pudimos pasar el gasto. Probá de nuevo.",
}

export {
  ALL_EXPENSES,
  CREDIT_CARD,
  DAILY,
  DELETE_EXPENSE,
  EXPENSE_FORM,
  EXPENSE_LIST,
  EXPENSE_NOTE_MAX_LENGTH,
  EXPENSE_TABLE,
  FX_SOURCE_LABELS,
  installmentsLabel,
  MAX_INSTALLMENTS,
  MONTH_SUMMARY,
  MOVE_EXPENSE,
  RECENT,
  RECURRING_PAYMENT,
  TRANSACTIONS,
  UNDO_TOAST_MS,
}
