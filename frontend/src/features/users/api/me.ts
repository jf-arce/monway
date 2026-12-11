import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import { apiGet } from "@/lib/api-client"

// Los datos de la cuenta todavía no se editan, y al cerrar sesión se vacía la caché
const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: () => apiGet<components["schemas"]["MeOut"]>("users/me"),
  staleTime: Infinity,
})

export { meQuery }
