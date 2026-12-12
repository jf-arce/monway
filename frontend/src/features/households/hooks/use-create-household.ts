import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createHousehold, householdsQuery } from "@/features/households/api/households"

function useCreateHousehold() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createHousehold,
    // El selector lista los hogares: se vuelve a pedir para que aparezca el nuevo
    onSuccess: () => queryClient.invalidateQueries({ queryKey: householdsQuery.queryKey }),
  })
}

export { useCreateHousehold }
