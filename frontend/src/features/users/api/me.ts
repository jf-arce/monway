import { queryOptions } from "@tanstack/react-query"
import type { components } from "@/api/schema"
import { apiGet, apiPostVoid } from "@/lib/api-client"

type Me = components["schemas"]["MeOut"]

// Los datos de la cuenta todavía no se editan, y al cerrar sesión se vacía la caché
const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: () => apiGet<Me>("users/me"),
  staleTime: Infinity,
})

const finishOnboarding = () => apiPostVoid("users/me/onboarding/finish", {})

const hideSetup = () => apiPostVoid("users/me/setup/hide", {})

export { finishOnboarding, hideSetup, meQuery }
export type { Me }
