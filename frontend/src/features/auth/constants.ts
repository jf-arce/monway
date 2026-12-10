// Mismo máximo que first_name y last_name en el backend
export const NAME_MAX_LENGTH = 150

// El backend no exige mayúscula ni número, pero sí rechaza claves muy comunes
export const PASSWORD_PATTERN = /^(?=.*[A-Z])(?=.*\d).{8,}$/
export const PASSWORD_RULE = "Mínimo 8 caracteres, una mayúscula y un número."

export const ERRORS = {
  firstNameRequired: "Escribí tu nombre.",
  lastNameRequired: "Escribí tu apellido.",
  nameTooLong: `Usá hasta ${NAME_MAX_LENGTH} caracteres.`,
  emailRequired: "Escribí tu correo.",
  emailInvalid: "Revisá el correo, parece incompleto.",
  passwordRequired: "Escribí tu contraseña.",
  phoneInvalid: "Revisá el número de teléfono.",
  phoneAreaCode: "Incluí la característica, por ejemplo 11 o 381.",
  termsRequired: "Tenés que aceptar los términos para crear la cuenta.",
}
