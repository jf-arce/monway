import { useQuery } from "@tanstack/react-query"
import { householdsQuery } from "@/features/households/api/households"

// El hogar activo sale de la lista que ya usa el menú, que trae nombre, color y rol
function useActiveHousehold(householdId: string | undefined) {
  const { data, isPending, isError, refetch } = useQuery(householdsQuery)
  return { household: data?.find((household) => household.id === householdId), isPending, isError, refetch }
}

export { useActiveHousehold }
