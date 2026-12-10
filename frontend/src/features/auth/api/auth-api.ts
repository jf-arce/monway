import { queryOptions } from "@tanstack/react-query"
import { type AuthBody, AuthRequestError, request, STATUS } from "@/features/auth/api/allauth-client"
import type { LoginValues, SignupValues } from "@/features/auth/schemas/auth-schemas"

async function getSession() {
  const response = await request("session")
  if (response.status === STATUS.unauthorized) return null
  if (response.status !== STATUS.ok) throw new AuthRequestError()
  const body: AuthBody = await response.json()
  return body.data?.user ?? null
}

// 409: ya había una sesión abierta, así que se puede seguir
async function authenticate(path: string, values: LoginValues | SignupValues) {
  const response = await request(path, "POST", values)
  if (response.status === STATUS.ok || response.status === STATUS.conflict) return
  if (response.status === STATUS.tooManyRequests) {
    throw new AuthRequestError([{ code: "too_many_requests", message: "" }])
  }
  const body: AuthBody = await response.json()
  throw new AuthRequestError(body.errors)
}

const login = (values: LoginValues) => authenticate("login", values)
const signup = (values: SignupValues) => authenticate("signup", values)

async function logout() {
  // allauth responde 401 cuando la sesión quedó cerrada
  const response = await request("session", "DELETE")
  if (response.status !== STATUS.unauthorized) throw new AuthRequestError()
}

// La sesión solo cambia al entrar o salir, y eso ya actualiza la caché.
// Sin reintentos para no dejar la pantalla en blanco si el servidor no responde
const sessionQuery = queryOptions({ 
  queryKey: ["session"], 
  queryFn: getSession,
  retry: false, // Si el servidor no responde, se muestra la pantalla de login
  staleTime: Infinity // La sesión no cambia mientras la app está abierta, y si cambia se actualiza la caché
})

export { login, logout, sessionQuery, signup }
