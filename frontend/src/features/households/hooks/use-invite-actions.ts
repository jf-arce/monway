import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { Space } from "@/config/paths"
import { createInvite, invitesQuery, revokeInvite } from "@/features/households/api/households"
import type { ChangeableRole } from "@/features/households/api/households"

function useInviteActions(space: Space) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: invitesQuery(space).queryKey })

  const create = useMutation({
    mutationFn: (role: ChangeableRole) => createInvite(space, role),
    onSuccess: refresh,
  })
  const revoke = useMutation({
    mutationFn: (inviteId: string) => revokeInvite(space, inviteId),
    onSuccess: refresh,
  })

  return { create, revoke }
}

export { useInviteActions }
