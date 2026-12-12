import { z } from "zod"
import { CREATE_HOUSEHOLD, HOUSEHOLD_NAME_MAX_LENGTH } from "@/features/households/constants"

// Los nombres de los campos son los que espera el backend
const householdSchema = z.object({
  name: z.string().trim().min(1, CREATE_HOUSEHOLD.nameRequired).max(HOUSEHOLD_NAME_MAX_LENGTH, CREATE_HOUSEHOLD.nameTooLong),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, CREATE_HOUSEHOLD.invalidColor),
})

type HouseholdValues = z.output<typeof householdSchema>

export { householdSchema }
export type { HouseholdValues }
