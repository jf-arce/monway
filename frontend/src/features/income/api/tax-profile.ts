import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import { PERSONAL } from "@/config/paths"
import { apiGet, apiPut } from "@/lib/api-client"

type TaxProfile = components["schemas"]["TaxProfileOut"]
type TaxProfileBody =
  | components["schemas"]["TaxNoneIn"]
  | components["schemas"]["TaxRegisteredIn"]
  | components["schemas"]["TaxMonotributoIn"]
type MonotributoBody = components["schemas"]["TaxMonotributoIn"]
type MonotributoCategory = components["schemas"]["MonotributoCategory"]

const taxProfileQuery = queryOptions({
  queryKey: ["tax-profile"],
  queryFn: () => apiGet<TaxProfile>("tax-profile", PERSONAL),
})

const saveTaxProfile = (body: TaxProfileBody) => apiPut<TaxProfile>("tax-profile", body, PERSONAL)

export { saveTaxProfile, taxProfileQuery }
export type { MonotributoBody, MonotributoCategory, TaxProfile, TaxProfileBody }
