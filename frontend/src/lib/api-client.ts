import { env } from "@/config/env"
import type { Space } from "@/config/paths"
import { getCsrfToken } from "@/lib/csrf"

class ApiError extends Error {
  readonly status: number

  constructor(path: string, status: number) {
    super(`Falló el pedido a ${path}: ${status}`)
    this.status = status
  }
}

const spaceRoot = (space: Space) => (space.kind === "personal" ? "personal" : `households/${space.id}`)

// Pedidos a la API de Ninja. Los de allauth van por su propio cliente.
// Con un espacio, la ruta cuelga de él: sin espacio van `users/me` y `households`
async function apiGet<T>(path: string, space?: Space): Promise<T> {
  const fullPath = [space && spaceRoot(space), path].filter(Boolean).join("/")
  const response = await fetch(`${env.VITE_API_URL}/api/${fullPath}`, {
    credentials: "include",
    headers: { "X-CSRFToken": getCsrfToken() },
  })
  if (!response.ok) throw new ApiError(fullPath, response.status)
  return response.json()
}

export { ApiError, apiGet }
