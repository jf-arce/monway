import type { components } from "@/api/schema"

type PaymentMethodKind = components["schemas"]["PaymentMethodKind"]

// Los mismos máximos que el backend
const PAYMENT_METHOD_NAME_MAX_LENGTH = 40
const LAST4_LENGTH = 4
const MONTH_DAY_MAX = 31
const FULL_NUMBER_DIGITS = 13

// Tipos que se eligen al agregar: el efectivo se prende y apaga desde su fila
const CREATABLE_KINDS = ["account", "credit_card", "wallet"] as const satisfies readonly PaymentMethodKind[]

// Orden en que se muestran los grupos
const KIND_ORDER = ["account", "credit_card", "wallet", "cash"] as const satisfies readonly PaymentMethodKind[]

const KIND_LABELS: Record<PaymentMethodKind, { group: string; tab: string; one: string }> = {
  account: { group: "Cuentas", tab: "Cuenta", one: "Cuenta" },
  credit_card: { group: "Tarjetas de crédito", tab: "Crédito", one: "Tarjeta de crédito" },
  wallet: { group: "Billeteras", tab: "Billetera", one: "Billetera" },
  cash: { group: "Efectivo", tab: "Efectivo", one: "Efectivo" },
}

const PAYMENT_METHODS = {
  title: "Medios de pago",
  add: "Agregar medio",
  loadFailed: "No pudimos cargar tus medios de pago.",
  retry: "Reintentar",
  emptyTitle: "Todavía no cargaste medios de pago",
  emptyDescription: "Sumá una cuenta, una tarjeta o una billetera para elegirla después en tus gastos.",
  cash: "Efectivo",
  cashDescription: "Para lo que pagás en mano.",
  cashSwitch: "Pago en efectivo",
  cashFailed: "No pudimos actualizar el efectivo. Probá de nuevo.",
  searchLabel: "Buscar medios de pago",
  searchPlaceholder: "Buscar por nombre",
  kindsLabel: "Filtrar por tipo",
  allKinds: "Todos los tipos",
  manyKinds: (count: number) => `${count} tipos`,
  noResults: "No hay medios que coincidan",
  clearFilters: "Limpiar filtros",
  loaded: (count: number) => (count === 1 ? "1 cargada" : `${count} cargadas`),
  results: (count: number) => `${count} ${count === 1 ? "resultado" : "resultados"}`,
  edit: (name: string) => `Editar ${name}`,
  remove: (name: string) => `Eliminar ${name}`,
  last4: (digits: string) => `Termina en ${digits}`,
  closingDay: (day: number) => `Cierra el ${day}`,
  dueDay: (day: number) => `Vence el ${day}`,
}

const PAYMENT_METHOD_FORM = {
  newTitle: "Agregar medio de pago",
  editTitle: "Editar medio de pago",
  kind: "Tipo de medio",
  name: "Nombre",
  provider: { wallet: "Billetera", credit_card: "Marca de la tarjeta" } satisfies Partial<Record<PaymentMethodKind, string>>,
  providerPlaceholder: "Elegí una opción",
  bank: { account: "Banco (opcional)", credit_card: "Banco emisor (opcional)" } satisfies Partial<Record<PaymentMethodKind, string>>,
  noBank: "Sin banco",
  providerSearch: "Buscar",
  providerEmpty: "No encontramos esa opción. Probá con Otra.",
  providerRequired: "Elegí una opción o Otra.",
  otherProvider: "Otra",
  namePlaceholder: { account: "Cuenta sueldo", credit_card: "Visa", wallet: "Mercado Pago", cash: "Efectivo" } satisfies Record<PaymentMethodKind, string>,
  nameRequired: "Escribí el nombre.",
  nameTooLong: `Usá hasta ${PAYMENT_METHOD_NAME_MAX_LENGTH} caracteres.`,
  nameFullNumber: "No escribas el número completo. Alcanza con el nombre y los últimos 4 dígitos.",
  last4: "Últimos 4 dígitos (opcional)",
  last4Invalid: `Escribí ${LAST4_LENGTH} dígitos.`,
  closingDay: "Día de cierre (opcional)",
  dueDay: "Día de vencimiento (opcional)",
  dayInvalid: `Elegí un día del 1 al ${MONTH_DAY_MAX}.`,
  kindHelp: {
    account: "Caja de ahorro o cuenta corriente. Sirve para gastos con débito o transferencia.",
    credit_card: "Para gastos que pagás después, en el resumen de la tarjeta.",
    wallet: "Billeteras virtuales y apps de pago.",
    cash: "",
  } satisfies Record<PaymentMethodKind, string>,
  submitNew: "Agregar",
  submitEdit: "Guardar cambios",
  cancel: "Cancelar",
  added: "Medio de pago agregado",
  saved: "Cambios guardados",
  failed: "No pudimos guardar el medio de pago. Revisá los datos y probá de nuevo.",
  unexpected: "No pudimos conectarnos. Probá de nuevo en un rato.",
}

const DELETE_PAYMENT_METHOD = {
  title: "Eliminar medio de pago",
  description: (name: string) => `Vas a eliminar "${name}". Esta acción no se puede deshacer.`,
  confirm: "Eliminar",
  cancel: "Cancelar",
  deleted: "Medio de pago eliminado",
  inUse: "Lo usan gastos o ingresos. Cambialo en cada uno antes de eliminarlo.",
  failed: "No pudimos eliminar el medio de pago. Probá de nuevo.",
}

export {
  CREATABLE_KINDS,
  DELETE_PAYMENT_METHOD,
  FULL_NUMBER_DIGITS,
  KIND_LABELS,
  KIND_ORDER,
  LAST4_LENGTH,
  MONTH_DAY_MAX,
  PAYMENT_METHODS,
  PAYMENT_METHOD_FORM,
  PAYMENT_METHOD_NAME_MAX_LENGTH,
}
export type { PaymentMethodKind }
