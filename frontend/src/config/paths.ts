const SECTIONS = ["home", "expenses", "transactions", "income", "more", "members", "payment-methods"] as const

type Section = (typeof SECTIONS)[number]

type Space = { kind: "personal" } | { kind: "household"; id: string }

// Ingresos y medios de pago son solo de Personal: bajo un hogar se redirige. Hogar (members) es solo de un hogar
const SPACE_SECTIONS: Record<Space["kind"], readonly Section[]> = {
  personal: ["home", "expenses", "transactions", "income", "more", "payment-methods"],
  household: ["home", "expenses", "transactions", "more", "members"],
}

const PERSONAL: Space = { kind: "personal" }

const householdSpace = (id: string): Space => ({ kind: "household", id })

const spacePrefix = (space: Space) => (space.kind === "personal" ? "/personal" : `/households/${space.id}`)

const spacePath = (space: Space, section: Section) => `${spacePrefix(space)}/${section}`

const householdEditPath = (householdId: string) => `${spacePath(householdSpace(householdId), "members")}/edit`

// `/expenses` es la vista de todos los gastos en los dos espacios. Las vistas por tipo son solo de Personal
const DAILY_EXPENSES_PATH = `${spacePath(PERSONAL, "expenses")}/daily`

const RECURRING_EXPENSES_PATH = `${spacePath(PERSONAL, "expenses")}/recurring`

const PERSONAL_HOME = spacePath(PERSONAL, "home")

// El mes que se está mirando
const MONTH_PARAM = "month"

// Para no perder el mes al cambiar de vista
function keepMonth(search: string) {
  const month = new URLSearchParams(search).get(MONTH_PARAM)
  return month ? `?${new URLSearchParams({ [MONTH_PARAM]: month })}` : ""
}

// Crear un hogar y cargar un gasto se abren sobre la pantalla actual, así que van como parámetro y no como ruta
const NEW_PARAM = "new"

// `expense` es el +: en Personal pregunta el tipo y los otros dos abren su alta
type NewDialog = "household" | "expense" | "daily" | "recurring"

const isNew = (search: string, dialog: NewDialog) => new URLSearchParams(search).get(NEW_PARAM) === dialog

function withNew(search: string, dialog: NewDialog) {
  const params = new URLSearchParams(search)
  params.set(NEW_PARAM, dialog)
  return `?${params}`
}

// Cargar un gasto a partir de otro: `repeat` deja el monto para escribirlo y `duplicate` lo copia
const COPY_PARAMS = ["repeat", "duplicate"] as const

type CopyKind = (typeof COPY_PARAMS)[number]

function withCopy(search: string, kind: CopyKind, expenseId: string) {
  const params = new URLSearchParams(withNew(search, "daily"))
  params.set(kind, expenseId)
  return `?${params}`
}

function copyOf(search: string) {
  const params = new URLSearchParams(search)
  for (const kind of COPY_PARAMS) {
    const id = params.get(kind)
    if (id) return { kind, id }
  }
  return undefined
}

function withoutNew(search: string) {
  const params = new URLSearchParams(search)
  params.delete(NEW_PARAM)
  for (const kind of COPY_PARAMS) params.delete(kind)
  return params.size > 0 ? `?${params}` : ""
}

// Primeros pasos queda fuera de los espacios: es un recorrido de pantalla completa
const ONBOARDING_STEPS = ["payment-methods", "expenses", "income"] as const

type OnboardingStep = (typeof ONBOARDING_STEPS)[number]

const ONBOARDING_PATH = "/onboarding"

const onboardingPath = (step?: OnboardingStep | "done") => (step ? `${ONBOARDING_PATH}/${step}` : ONBOARDING_PATH)

const invitePath = (token: string) => `/invite/${token}`

const isSection = (value: string | undefined): value is Section => SECTIONS.some((section) => section === value)

const SPACE_PATH = /^\/(?:personal|households\/[^/]+)\/([^/]+)/

function sectionOf(pathname: string): Section | undefined {
  const section = SPACE_PATH.exec(pathname)?.[1]
  return isSection(section) ? section : undefined
}

// Cambiar de espacio conserva solo la sección: los ids de un espacio no existen en el otro
function switchSpacePath(pathname: string, target: Space) {
  const section = sectionOf(pathname)
  return spacePath(target, section && SPACE_SECTIONS[target.kind].includes(section) ? section : "home")
}

const paths = {
  personal: "personal",
  household: "households/:householdId",
  newHousehold: "households/new",
  invite: "invite/:token",
  onboarding: "onboarding",
  auth: {
    login: "/auth/login",
    register: "/auth/register",
  },
} as const

export {
  copyOf,
  DAILY_EXPENSES_PATH,
  keepMonth,
  MONTH_PARAM,
  ONBOARDING_PATH,
  ONBOARDING_STEPS,
  PERSONAL,
  PERSONAL_HOME,
  RECURRING_EXPENSES_PATH,
  SECTIONS,
  SPACE_SECTIONS,
  householdEditPath,
  householdSpace,
  invitePath,
  isNew,
  withCopy,
  onboardingPath,
  paths,
  sectionOf,
  spacePath,
  spacePrefix,
  switchSpacePath,
  withNew,
  withoutNew,
}
export type { OnboardingStep, Section, Space }
