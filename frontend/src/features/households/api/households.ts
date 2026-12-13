import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import type { Space } from "@/config/paths"
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client"

type Household = components["schemas"]["HouseholdOut"]
type SpaceInfo = components["schemas"]["SpaceOut"]
type Member = components["schemas"]["MemberOut"]
type ChangeableRole = components["schemas"]["RoleIn"]["role"]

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

const membersQuery = (space: Space) =>
  queryOptions({
    queryKey: ["members", space],
    queryFn: () => apiGet<Member[]>("members", space),
  })

const createHousehold = (values: components["schemas"]["HouseholdIn"]) => apiPost<Household>("households", values)

const updateHousehold = (space: Space, values: components["schemas"]["HouseholdUpdateIn"]) =>
  apiPatch<Household>("", values, space)

const changeMemberRole = (space: Space, memberId: string, role: ChangeableRole) =>
  apiPatch<Member>(`members/${memberId}`, { role }, space)

const removeMember = (space: Space, memberId: string) => apiDelete(`members/${memberId}`, space)

export { changeMemberRole, createHousehold, householdsQuery, membersQuery, removeMember, spaceQuery, updateHousehold }
export type { ChangeableRole, Household, Member, SpaceInfo }
