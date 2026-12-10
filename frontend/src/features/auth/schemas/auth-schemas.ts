import { isValidPhoneNumber } from "react-phone-number-input"
import { z } from "zod"
import { ERRORS, NAME_MAX_LENGTH, PASSWORD_PATTERN, PASSWORD_RULE } from "@/features/auth/constants"
import { toMobileNumber } from "@/features/auth/utils/to-mobile-number"

function name(requiredMessage: string) {
  return z.string().trim().min(1, requiredMessage).max(NAME_MAX_LENGTH, ERRORS.nameTooLong)
}

const email = z.string().trim().min(1, ERRORS.emailRequired).pipe(z.email(ERRORS.emailInvalid))

const phone = z
  .string()
  .transform(toMobileNumber)
  .refine((value) => value === "" || isValidPhoneNumber(value), ERRORS.phoneInvalid)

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
