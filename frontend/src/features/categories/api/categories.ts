import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import { apiGet } from "@/lib/api-client"

type Category = components["schemas"]["CategoryOut"]

// Las categorías son del sistema y no cambian: sirven para toda la sesión
const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: () => apiGet<Category[]>("categories"),
  staleTime: Infinity,
})

export { categoriesQuery }
export type { Category }
