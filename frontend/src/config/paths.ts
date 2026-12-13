const SECTIONS = ["home", "expenses", "transactions", "income", "more", "members"] as const

type Section = (typeof SECTIONS)[number]

type Space = { kind: "personal" } | { kind: "household"; id: string }

// Ingresos es solo de Personal: bajo un hogar se redirige. Hogar (members) es solo de un hogar
const SPACE_SECTIONS: Record<Space["kind"], readonly Section[]> = {
  personal: ["home", "expenses", "transactions", "income", "more"],
  household: ["home", "expenses", "transactions", "more", "members"],
}

const PERSONAL: Space = { kind: "personal" }

const householdSpace = (id: string): Space => ({ kind: "household", id })

const spacePrefix = (space: Space) => (space.kind === "personal" ? "/personal" : `/households/${space.id}`)

const spacePath = (space: Space, section: Section) => `${spacePrefix(space)}/${section}`

const householdEditPath = (householdId: string) => `${spacePrefix(householdSpace(householdId))}/edit`

const PERSONAL_HOME = spacePath(PERSONAL, "home")

const NEW_HOUSEHOLD = "/households/new"

const invitePath = (token: string) => `/invite/${token}`

const isSection = (value: string | undefined): value is Section => SECTIONS.some((section) => section === value)

const SPACE_PATH = /^\/(?:personal|households\/[^/]+)\/([^/]+)/

// Cambiar de espacio conserva solo la sección: los ids de un espacio no existen en el otro
function switchSpacePath(pathname: string, target: Space) {
  const section = SPACE_PATH.exec(pathname)?.[1]
  return spacePath(target, isSection(section) && SPACE_SECTIONS[target.kind].includes(section) ? section : "home")
}

const paths = {
  personal: "personal",
  household: "households/:householdId",
  newHousehold: "households/new",
  invite: "invite/:token",
  auth: {
    login: "/auth/login",
    register: "/auth/register",
  },
} as const

export {
  NEW_HOUSEHOLD,
  PERSONAL,
  PERSONAL_HOME,
  SECTIONS,
  SPACE_SECTIONS,
  householdEditPath,
  householdSpace,
  invitePath,
  paths,
  spacePath,
  spacePrefix,
  switchSpacePath,
}
export type { Section, Space }
