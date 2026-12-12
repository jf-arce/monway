import { useQuery } from "@tanstack/react-query"
import { householdsQuery } from "@/features/households/api/households"
import { useSpace } from "@/hooks/use-space"

function useActiveHousehold() {
  const space = useSpace()
  const { data } = useQuery(householdsQuery)
  return space.kind === "household" ? data?.find((household) => household.id === space.id) : undefined
}

export { useActiveHousehold }
