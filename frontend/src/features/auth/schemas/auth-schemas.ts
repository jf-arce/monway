import { isValidPhoneNumber } from "react-phone-number-input"
import { z } from "zod"
import { ERRORS, NAME_MAX_LENGTH, PASSWORD_PATTERN, PASSWORD_RULE } from "@/features/auth/constants"
import { toMobileNumber } from "@/features/auth/utils/to-mobile-number"

function name(requiredMessage: string) {
  return z.string().trim().min(1, requiredMessage).max(NAME_MAX_LENGTH, ERRORS.nameTooLong)
}

const email = z.string().trim().min(1, ERRORS.emailRequired).pipe(z.email(ERRORS.emailInvalid))

// Las características argentinas empiezan con 11, 2 o 3. Sin esto, "15 2345 6789"
// pasa como válido aunque le falte la característica
const MISSING_AREA_CODE = /^\+549(?!11|2|3)/

const phone = z
  .string()
  .transform(toMobileNumber)
  .refine((value) => value === "" || isValidPhoneNumber(value), { error: ERRORS.phoneInvalid, abort: true })
  .refine((value) => !MISSING_AREA_CODE.test(value), ERRORS.phoneAreaCode)

const loginSchema = z.object({
  email,
  password: z.string().min(1, ERRORS.passwordRequired),
})

// Los nombres de los campos son los que espera el backend
const signupSchema = z.object({
  first_name: name(ERRORS.firstNameRequired),
  last_name: name(ERRORS.lastNameRequired),
  email,
  phone,
  password: z.string().min(1, ERRORS.passwordRequired).regex(PASSWORD_PATTERN, PASSWORD_RULE),
  terms: z.boolean().refine(Boolean, ERRORS.termsRequired),
})

type LoginValues = z.output<typeof loginSchema>
type SignupValues = z.output<typeof signupSchema>

export { loginSchema, signupSchema }
export type { LoginValues, SignupValues }
