import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { Space } from "@/config/paths"
import { householdsQuery, spaceQuery, updateHousehold } from "@/features/households/api/households"
import type { HouseholdValues } from "@/features/households/schemas/household-schema"

function useUpdateHousehold(space: Space) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (values: HouseholdValues) => updateHousehold(space, values),
    // El menú lista los hogares con su nombre y color, y el espacio guarda el nombre
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: householdsQuery.queryKey }),
        queryClient.invalidateQueries({ queryKey: spaceQuery(space).queryKey }),
      ]),
  })
}

export { useUpdateHousehold }
