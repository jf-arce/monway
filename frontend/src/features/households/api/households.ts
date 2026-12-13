import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import type { Space } from "@/config/paths"
import { apiGet, apiPatch, apiPost } from "@/lib/api-client"

type Household = components["schemas"]["HouseholdOut"]
type SpaceInfo = components["schemas"]["SpaceOut"]

const householdsQuery = queryOptions({
  queryKey: ["households"],
  queryFn: () => apiGet<Household[]>("households"),
})

// Valida que la persona tenga acceso al espacio y trae su rol
const spaceQuery = (space: Space) =>
  queryOptions({
    queryKey: ["space", space],
    queryFn: () => apiGet<SpaceInfo>("", space),
  })

const createHousehold = (values: components["schemas"]["HouseholdIn"]) => apiPost<Household>("households", values)

const updateHousehold = (space: Space, values: components["schemas"]["HouseholdUpdateIn"]) =>
  apiPatch<Household>("", values, space)

export { createHousehold, householdsQuery, spaceQuery, updateHousehold }
export type { Household, SpaceInfo }
