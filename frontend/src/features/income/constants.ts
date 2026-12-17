import { Briefcase, CircleDollarSign, HeartHandshake, House, Hourglass } from "lucide-react"
import type { IncomeKind } from "@/features/income/api/income"
import type { MonotributoCategory } from "@/features/income/api/tax-profile"

const KINDS = ["salary", "pension", "rent", "benefit", "other"] as const satisfies readonly IncomeKind[]

const KIND_LABELS: Record<IncomeKind, string> = {
  salary: "Sueldo",
  pension: "Jubilación",
  rent: "Alquiler",
  benefit: "Asignaciones",
  other: "Otro",
}

const KIND_DESCRIPTIONS: Record<IncomeKind, string> = {
  salary: "Lo que cobrás de tu trabajo, en relación de dependencia.",
  pension: "Tu haber previsional o una pensión.",
  rent: "Lo que te pagan por alquilar una propiedad.",
  benefit: "AUH, asignaciones familiares y otros beneficios.",
  other: "Honorarios, changas, ventas o cualquier otro cobro.",
}

const KIND_ICONS = {
  salary: Briefcase,
  pension: Hourglass,
  rent: House,
  benefit: HeartHandshake,
  other: CircleDollarSign,
} as const satisfies Record<IncomeKind, unknown>

// El aguinaldo solo existe en estos dos
const BONUS_KINDS: readonly IncomeKind[] = ["salary", "pension"]

const IRREGULAR = "irregular"

const INCOME_NAME_MAX_LENGTH = 60

const INCOME = {
  title: "Ingresos",
  sourcesTitle: "Lo que cobrás",
  add: "Agregar ingreso",
  emptyTitle: "Todavía no cargaste ingresos",
  emptyHelp: "Elegí qué cobrás para empezar.",
  edit: (name: string) => `Editar ${name}`,
  remove: (name: string) => `Eliminar ${name}`,
  noDeposit: "Sin cuenta elegida",
  depositTo: (name: string) => `Entra en ${name}`,
  nextCollection: (date: string) => `Próximo cobro: ${date}`,
  irregular: "Sin fecha fija",
  withBonus: "Con aguinaldo",
  variableAmount: "Variable",
  average: (amount: string) => `Promedio ${amount}`,
  loadFailed: "No pudimos cargar tus ingresos.",
  retry: "Reintentar",
}

const INCOME_FORM = {
  newTitle: "Agregar ingreso",
  editTitle: "Editar ingreso",
  pickKind: "¿Qué cobrás?",
  amountKind: "Monto",
  fixed: "Fijo",
  varies: "Variable",
  amount: "Importe",
  average: "Promedio (opcional)",
  variesHelp: "Si querés, escribí un promedio de lo que suele entrar.",
  amountInvalid: "Escribí un importe mayor que 0, por ejemplo 1.200.000 o 1.500,50.",
  frequency: "Frecuencia",
  startsOn: "Próximo cobro",
  startsOnPlaceholder: "Elegí una fecha",
  startsOnRequired: "Elegí la fecha del próximo cobro.",
  bonus: "Cobro aguinaldo",
  currency: "Moneda",
  depositTo: "Entra en",
  noDeposit: "Sin cuenta elegida",
  addMethod: "Agregar medio",
  name: "Nombre",
  nameOptional: "Nombre (opcional)",
  namePlaceholder: "Para distinguirlo de otro",
  nameTooLong: `Usá hasta ${INCOME_NAME_MAX_LENGTH} caracteres.`,
  submitNew: "Agregar",
  submitEdit: "Guardar cambios",
  cancel: "Cancelar",
  added: "Ingreso agregado",
  saved: "Cambios guardados",
  loadFailed: "No pudimos cargar los datos del ingreso.",
  failed: "No pudimos guardar el ingreso. Revisá los datos y probá de nuevo.",
  unexpected: "No pudimos conectarnos. Probá de nuevo en un rato.",
}

const MONOTRIBUTO_CATEGORIES = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"] as const satisfies readonly MonotributoCategory[]

const TAX = {
  title: "¿Facturás?",
  none: "No facturo",
  monotributo: "Monotributo",
  registered: "Responsable inscripto",
  edit: "Editar",
  editAria: "Editar monotributo",
  summary: (category: string) => `Categoría ${category}`,
  fee: (amount: string) => `Cuota ${amount}`,
  feeDay: (day: number) => `vence el ${day}`,
  inExpenses: "Sumada a tus gastos",
  noIncome: "No tengo ingresos propios",
  loadFailed: "No pudimos cargar tu condición fiscal.",
  retry: "Reintentar",
  saveFailed: "No pudimos guardar los cambios. Probá de nuevo.",
  saved: "Cambios guardados",
  leaveTitle: "Dejar el monotributo",
  leaveDescription: "Vas a quitar la cuota de tus gastos. Podés volver a cargarla cuando quieras.",
  leaveConfirm: "Quitar",
  leaveCancel: "Cancelar",
}

const MONOTRIBUTO_FORM = {
  title: "Monotributo",
  category: "Categoría",
  categoryPlaceholder: "Elegí tu categoría",
  categoryRequired: "Elegí tu categoría.",
  categoryOption: (category: string) => `Categoría ${category}`,
  fee: "Cuota mensual (opcional)",
  feeInvalid: "Escribí un importe mayor que 0, por ejemplo 45.000 o 45.000,50.",
  dueDay: "Día de vencimiento (opcional)",
  addToExpenses: "Sumar la cuota a tus gastos",
  addToExpensesHelp: "Escribí la cuota y el día de vencimiento para sumarla.",
  addToExpensesRequired: "Para sumar la cuota escribí el importe y el día.",
  submit: "Guardar",
  cancel: "Cancelar",
  loadFailed: "No pudimos cargar los datos del monotributo.",
  failed: "No pudimos guardar el monotributo. Revisá los datos y probá de nuevo.",
  unexpected: "No pudimos conectarnos. Probá de nuevo en un rato.",
}

const DELETE_INCOME = {
  action: "Eliminar",
  title: "Eliminar ingreso",
  description: (name: string) => `Vas a eliminar "${name}". Esta acción no se puede deshacer.`,
  confirm: "Eliminar",
  cancel: "Cancelar",
  deleted: "Ingreso eliminado",
  failed: "No pudimos eliminar el ingreso. Probá de nuevo.",
}

export {
  BONUS_KINDS,
  DELETE_INCOME,
  INCOME,
  INCOME_FORM,
  INCOME_NAME_MAX_LENGTH,
  IRREGULAR,
  KIND_DESCRIPTIONS,
  KIND_ICONS,
  KIND_LABELS,
  KINDS,
  MONOTRIBUTO_CATEGORIES,
  MONOTRIBUTO_FORM,
  TAX,
}
