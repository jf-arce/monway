import type { FieldValues, Path, UseFormSetError } from "react-hook-form"
import { AuthRequestError } from "@/features/auth/api/allauth-client"
import { ERRORS, SERVER_ERRORS } from "@/features/auth/constants"

function showServerErrors<T extends FieldValues>(error: unknown, fields: readonly Path<T>[], setError: UseFormSetError<T>) {
  const errors = error instanceof AuthRequestError ? error.errors : []
  if (errors.length === 0) setError("root", { message: ERRORS.unexpected })

  for (const { code, param, message } of errors) {
    const field = fields.find((name) => name === param)
    setError(field ?? "root", { message: SERVER_ERRORS[code] ?? message }, { shouldFocus: true })
  }
}

export { showServerErrors }
