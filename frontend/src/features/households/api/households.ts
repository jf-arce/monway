import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import type { Space } from "@/config/paths"
import { apiDelete, apiGet, apiPatch, apiPost, apiPostVoid } from "@/lib/api-client"

type Household = components["schemas"]["HouseholdOut"]
type SpaceInfo = components["schemas"]["SpaceOut"]
type Member = components["schemas"]["MemberOut"]
type InvitePreview = components["schemas"]["InvitePreviewOut"]
type Invite = components["schemas"]["InviteOut"]
type CreatedInvite = components["schemas"]["InviteCreatedOut"]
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

const invitesQuery = (space: Space) =>
  queryOptions({
    queryKey: ["invites", space],
    queryFn: () => apiGet<Invite[]>("invites", space),
  })

const invitePreviewQuery = (token: string) =>
  queryOptions({
    queryKey: ["invite", token],
    queryFn: () => apiGet<InvitePreview>(`invites/${token}`),
    retry: false,
  })

const acceptInvite = (token: string) => apiPost<InvitePreview>(`invites/${token}/accept`, undefined)

const createInvite = (space: Space, role: ChangeableRole) => apiPost<CreatedInvite>("invites", { role }, space)

const revokeInvite = (space: Space, inviteId: string) => apiDelete(`invites/${inviteId}`, space)

const createHousehold = (values: components["schemas"]["HouseholdIn"]) => apiPost<Household>("households", values)

const updateHousehold = (space: Space, values: components["schemas"]["HouseholdUpdateIn"]) =>
  apiPatch<Household>("", values, space)

const changeMemberRole = (space: Space, memberId: string, role: ChangeableRole) =>
  apiPatch<Member>(`members/${memberId}`, { role }, space)

const approveMember = (space: Space, memberId: string) => apiPost<Member>(`members/${memberId}/approve`, undefined, space)

const removeMember = (space: Space, memberId: string) => apiDelete(`members/${memberId}`, space)

const transferHousehold = (space: Space, memberId: string) => apiPostVoid("transfer", { member_id: memberId }, space)

const deleteHousehold = (space: Space) => apiDelete("", space)

export { acceptInvite, approveMember, changeMemberRole, createHousehold, createInvite, deleteHousehold, householdsQuery, invitePreviewQuery, invitesQuery, membersQuery, removeMember, revokeInvite, spaceQuery, transferHousehold, updateHousehold }
export type { ChangeableRole, CreatedInvite, Household, Invite, InvitePreview, Member, SpaceInfo }
