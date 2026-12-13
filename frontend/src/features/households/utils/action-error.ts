import { ACTION_ERRORS } from "@/features/households/constants"
import { ApiError } from "@/lib/api-client"

// 403 y 409 se explican porque reintentar no sirve; con cualquier otro fallo (conexión, 5xx) se usa el texto de cada pantalla
function actionError(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.status === 403) return ACTION_ERRORS.forbidden
    if (error.status === 409) return ACTION_ERRORS.conflict
  }
  return fallback
}

export { actionError }
