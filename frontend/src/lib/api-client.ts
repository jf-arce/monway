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

async function send(path: string, space: Space | undefined, init: RequestInit): Promise<Response> {
  const fullPath = [space && spaceRoot(space), path].filter(Boolean).join("/")
  const response = await fetch(`${env.VITE_API_URL}/api/${fullPath}`, {
    ...init,
    credentials: "include",
    headers: { ...init.headers, "X-CSRFToken": getCsrfToken() },
  })
  if (!response.ok) throw new ApiError(fullPath, response.status)
  return response
}

async function request<T>(path: string, space: Space | undefined, init: RequestInit): Promise<T> {
  const response = await send(path, space, init)
  return response.json()
}

// Para las respuestas 204, que no traen cuerpo
async function requestVoid(path: string, space: Space | undefined, init: RequestInit) {
  await send(path, space, init)
}

// Pedidos a la API de Ninja. Los de allauth van por su propio cliente.
// Con un espacio, la ruta cuelga de él: sin espacio van `users/me` y `households`
const apiGet = <T>(path: string, space?: Space) => request<T>(path, space, {})

const sendJson = (method: "POST" | "PATCH" | "PUT", body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
})

const apiPost = <T>(path: string, body: unknown, space?: Space) => request<T>(path, space, sendJson("POST", body))

const apiPatch = <T>(path: string, body: unknown, space?: Space) => request<T>(path, space, sendJson("PATCH", body))

const apiPut = <T>(path: string, body: unknown, space?: Space) => request<T>(path, space, sendJson("PUT", body))

// Sin `Content-Type`: el navegador pone el del formulario con su separador
const apiPostForm = <T>(path: string, body: FormData, space?: Space) => request<T>(path, space, { method: "POST", body })

const apiDelete = (path: string, space?: Space) => requestVoid(path, space, { method: "DELETE" })

const apiPostVoid = (path: string, body: unknown, space?: Space) => requestVoid(path, space, sendJson("POST", body))

export { ApiError, apiDelete, apiGet, apiPatch, apiPost, apiPostForm, apiPostVoid, apiPut }
