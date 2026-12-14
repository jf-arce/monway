import { Briefcase, CircleDollarSign, HeartHandshake, House, Hourglass } from "lucide-react"
import type { IncomeKind } from "@/features/income/api/income"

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
  noDeposit: "Sin cuenta elegida",
  depositTo: (name: string) => `Entra en ${name}`,
  nextCollection: (date: string) => `Próximo cobro: ${date}`,
  irregular: "Sin fecha fija",
  withBonus: "Con aguinaldo",
  variableAmount: "Cambia",
  average: (amount: string) => `Promedio ${amount}`,
  loadFailed: "No pudimos cargar tus ingresos.",
  retry: "Reintentar",
}

const INCOME_FORM = {
  newTitle: "Agregar ingreso",
  editTitle: "Editar ingreso",
  pickKind: "¿Qué cobrás?",
  amountKind: "Monto",
  fixed: "Siempre igual",
  varies: "Cambia",
  amount: "Importe",
  average: "Promedio (opcional)",
  variesHelp: "Si querés, escribí un promedio de lo que suele entrar.",
  amountInvalid: "Escribí un importe mayor que 0, por ejemplo 1.200.000 o 1.500,50.",
  frequency: "Frecuencia",
  startsOn: "Próximo cobro",
  startsOnPlaceholder: "Elegí una fecha",
  startsOnRequired: "Elegí la fecha del próximo cobro.",
  bonus: "Cobro aguinaldo",
  moreOptions: "Más opciones",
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
}
