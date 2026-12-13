import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { Space } from "@/config/paths"
import {
  type ChangeableRole,
  approveMember,
  changeMemberRole,
  householdsQuery,
  membersQuery,
  removeMember,
} from "@/features/households/api/households"

function useMemberActions(space: Space) {
  const queryClient = useQueryClient()
  // La lista de miembros cambia, y el selector de espacios muestra la cantidad
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: membersQuery(space).queryKey }),
      queryClient.invalidateQueries({ queryKey: householdsQuery.queryKey }),
    ])

  const changeRole = useMutation({
    mutationFn: ({ memberId, role }: { memberId: string; role: ChangeableRole }) => changeMemberRole(space, memberId, role),
    onSuccess: refresh,
  })
  const approve = useMutation({
    mutationFn: (memberId: string) => approveMember(space, memberId),
    onSuccess: refresh,
  })
  const remove = useMutation({
    mutationFn: (memberId: string) => removeMember(space, memberId),
    onSuccess: refresh,
  })

  return { approve, changeRole, remove }
}

export { useMemberActions }
