import { queryOptions } from "@tanstack/react-query"
import { env } from "@/config/env"
import type { LoginValues, SignupValues } from "@/features/auth/schemas/auth-schemas"

const BASE_URL = `${env.VITE_API_URL}/_allauth/browser/v1/auth`
const STATUS = { ok: 200, unauthorized: 401, conflict: 409, tooManyRequests: 429 }

// A mano porque allauth no está en el OpenAPI de Ninja
type AuthError = { code: string; message: string; param?: string }
type AuthBody = { data?: { user?: { email: string } }; errors?: AuthError[] }

class AuthRequestError extends Error {
  errors: AuthError[]

  constructor(errors: AuthError[] = []) {
    super("Falló el pedido de autenticación")
    this.errors = errors
  }
}

function getCsrfToken() {
  return document.cookie.match(/(?:^|; )csrftoken=([^;]*)/)?.[1] ?? ""
}

async function request(path: string, method = "GET", values?: LoginValues | SignupValues) {
  const response = await fetch(`${BASE_URL}/${path}`, {
    method,
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-CSRFToken": getCsrfToken() },
    body: values && JSON.stringify(values),
  })
  if (response.status === STATUS.tooManyRequests) {
    throw new AuthRequestError([{ code: "too_many_requests", message: "" }])
  }
  const body: AuthBody = await response.json()
  return { status: response.status, body }
}

async function getSession() {
  const { status, body } = await request("session")
  if (status === STATUS.ok) return body.data?.user ?? null
  if (status === STATUS.unauthorized) return null
  throw new AuthRequestError()
}

// 409: ya había una sesión abierta, así que se puede seguir
async function authenticate(path: string, values: LoginValues | SignupValues) {
  const { status, body } = await request(path, "POST", values)
  if (status !== STATUS.ok && status !== STATUS.conflict) throw new AuthRequestError(body.errors)
}

const login = (values: LoginValues) => authenticate("login", values)
const signup = (values: SignupValues) => authenticate("signup", values)

async function logout() {
  // allauth responde 401 cuando la sesión quedó cerrada
  const { status } = await request("session", "DELETE")
  if (status !== STATUS.unauthorized) throw new AuthRequestError()
}

// La sesión solo cambia al entrar o salir, y eso ya actualiza la caché.
// Sin reintentos para no dejar la pantalla en blanco si el servidor no responde
const sessionQuery = queryOptions({ queryKey: ["session"], queryFn: getSession, retry: false, staleTime: Infinity })

export { AuthRequestError, login, logout, sessionQuery, signup }
