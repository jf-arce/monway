import { env } from "@/config/env"
import type { LoginValues, SignupValues } from "@/features/auth/schemas/auth-schemas"
import { getCsrfToken } from "@/lib/csrf"

const BASE_URL = `${env.VITE_API_URL}/_allauth/browser/v1/auth`

const PROVIDER_REDIRECT_URL = `${BASE_URL}/provider/redirect`

const STATUS = {
  ok: 200,
  unauthorized: 401,
  conflict: 409,
  tooManyRequests: 429
}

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

function request(path: string, method = "GET", values?: LoginValues | SignupValues) {
  return fetch(`${BASE_URL}/${path}`, {
    method,
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-CSRFToken": getCsrfToken() },
    body: values && JSON.stringify(values),
  })
}

export { AuthRequestError, PROVIDER_REDIRECT_URL, request, STATUS }
export type { AuthBody }
