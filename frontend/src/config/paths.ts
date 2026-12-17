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

const PERSONAL_HOME = spacePath(PERSONAL, "home")

// Crear un hogar se abre sobre la pantalla actual, así que va como parámetro y no como ruta
const NEW_PARAM = "new"
const NEW_HOUSEHOLD = "household"

const isNewHousehold = (search: string) => new URLSearchParams(search).get(NEW_PARAM) === NEW_HOUSEHOLD

function withNewHousehold(search: string) {
  const params = new URLSearchParams(search)
  params.set(NEW_PARAM, NEW_HOUSEHOLD)
  return `?${params}`
}

function withoutNewHousehold(search: string) {
  const params = new URLSearchParams(search)
  params.delete(NEW_PARAM)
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
  ONBOARDING_PATH,
  ONBOARDING_STEPS,
  PERSONAL,
  PERSONAL_HOME,
  SECTIONS,
  SPACE_SECTIONS,
  householdEditPath,
  householdSpace,
  invitePath,
  isNewHousehold,
  onboardingPath,
  paths,
  sectionOf,
  spacePath,
  spacePrefix,
  switchSpacePath,
  withNewHousehold,
  withoutNewHousehold,
}
export type { OnboardingStep, Section, Space }
