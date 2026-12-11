import { env } from "@/config/env"
import { getCsrfToken } from "@/lib/csrf"

// Pedidos a la API de Ninja. Los de allauth van por su propio cliente
async function apiGet<T>(path: string): Promise<T> {
  const response = await fetch(`${env.VITE_API_URL}/api/${path}`, {
    credentials: "include",
    headers: { "X-CSRFToken": getCsrfToken() },
  })
  if (!response.ok) throw new Error(`Falló el pedido a ${path}: ${response.status}`)
  return response.json()
}

export { apiGet }
