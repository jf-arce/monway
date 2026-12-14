import type { PaymentMethod } from "@/features/payment-methods/api/payment-methods"
import type { CREATABLE_KINDS } from "@/features/payment-methods/constants"
import { normalizeText } from "@/lib/normalize-text"

type FilterableKind = (typeof CREATABLE_KINDS)[number]

type MethodFilter = {
  query: string
  kinds: FilterableKind[]
}

const NO_FILTER: MethodFilter = { query: "", kinds: [] }

// Con pocos medios la barra no aporta
const MIN_METHODS_TO_FILTER = 5

const isFiltering = ({ query, kinds }: MethodFilter) => query.trim() !== "" || kinds.length > 0

// Busca sobre el nombre, con las palabras en cualquier orden
function filterMethods(methods: PaymentMethod[], { query, kinds }: MethodFilter) {
  const words = normalizeText(query).split(/\s+/).filter(Boolean)

  return methods.filter((method) => {
    if (kinds.length > 0 && !kinds.some((kind) => kind === method.kind)) return false
    const name = normalizeText(method.name)
    return words.every((word) => name.includes(word))
  })
}

export { filterMethods, isFiltering, MIN_METHODS_TO_FILTER, NO_FILTER }
export type { FilterableKind, MethodFilter }
