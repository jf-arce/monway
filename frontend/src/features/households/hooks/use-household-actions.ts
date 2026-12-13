import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { Space } from "@/config/paths"
import {
  deleteHousehold,
  householdsQuery,
  membersQuery,
  removeMember,
  spaceQuery,
  transferHousehold,
} from "@/features/households/api/households"

function useHouseholdActions(space: Space) {
  const queryClient = useQueryClient()

  // Después de salir o eliminar, el hogar ya no existe para esta persona: se descarta lo que había en caché
  const forget = async () => {
    queryClient.removeQueries({ queryKey: spaceQuery(space).queryKey })
    queryClient.removeQueries({ queryKey: membersQuery(space).queryKey })
    await queryClient.invalidateQueries({ queryKey: householdsQuery.queryKey })
  }

  const leave = useMutation({ mutationFn: (memberId: string) => removeMember(space, memberId) })
  const transfer = useMutation({
    mutationFn: (memberId: string) => transferHousehold(space, memberId),
    // Cambian los roles: el menú y la lista tienen que volver a pedirse
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: householdsQuery.queryKey }),
        queryClient.invalidateQueries({ queryKey: membersQuery(space).queryKey }),
        queryClient.invalidateQueries({ queryKey: spaceQuery(space).queryKey }),
      ]),
  })
  const destroy = useMutation({ mutationFn: () => deleteHousehold(space) })

  return { leave, transfer, destroy, forget }
}

export { useHouseholdActions }
