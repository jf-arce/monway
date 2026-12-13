import type { Member } from "@/features/households/api/households"
import type { Role } from "@/features/households/constants"
import { normalizeText } from "@/lib/normalize-text"

type MemberFilter = {
  query: string
  roles: Role[]
}

const NO_FILTER: MemberFilter = { query: "", roles: [] }

const isFiltering = ({ query, roles }: MemberFilter) => query.trim() !== "" || roles.length > 0

// Busca sobre el nombre que muestra la fila (el email si no cargó nombre), con las palabras en cualquier orden
function filterMembers(members: Member[], { query, roles }: MemberFilter) {
  const words = normalizeText(query).split(/\s+/).filter(Boolean)

  return members.filter((member) => {
    if (roles.length > 0 && !roles.includes(member.role)) return false
    const shown = normalizeText(member.name || member.email)
    return words.every((word) => shown.includes(word))
  })
}

export { filterMembers, isFiltering, NO_FILTER }
export type { MemberFilter }
