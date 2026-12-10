// Mismo máximo que first_name y last_name en el backend
export const NAME_MAX_LENGTH = 150

// Misma regla que el backend, que además rechaza claves comunes o parecidas a los datos de la cuenta
export const PASSWORD_PATTERN = /^(?=.*[A-Z])(?=.*\d).{8,}$/
export const PASSWORD_RULE = "Mínimo 8 caracteres, una mayúscula y un número."

export const ERRORS = {
  firstNameRequired: "Escribí tu nombre.",
  lastNameRequired: "Escribí tu apellido.",
  nameTooLong: `Usá hasta ${NAME_MAX_LENGTH} caracteres.`,
  emailRequired: "Escribí tu email.",
  emailInvalid: "Revisá el email, parece incompleto.",
  passwordRequired: "Escribí tu contraseña.",
  phoneInvalid: "Revisá el número de teléfono.",
  phoneAreaCode: "Incluí la característica, por ejemplo 11 o 381.",
  unexpected: "No pudimos conectarnos. Probá de nuevo en un rato.",
  tooManyAttempts: "Demasiados intentos. Probá de nuevo más tarde.",
  googleCancelled: "Cancelaste el ingreso con Google.",
  googleFailed: "No pudimos ingresar con Google. Probá de nuevo.",
}

// allauth responde en español de España o de usted: estos se reemplazan según el código
export const SERVER_ERRORS: Partial<Record<string, string>> = {
  email_taken: "Ya hay una cuenta con ese email.",
  email_password_mismatch: "El email o la contraseña no coinciden.",
  password_too_common: "Esa contraseña es muy común, elegí otra.",
  password_too_similar: "La contraseña se parece demasiado a tus datos.",
  too_many_login_attempts: ERRORS.tooManyAttempts,
  too_many_requests: ERRORS.tooManyAttempts,
}
