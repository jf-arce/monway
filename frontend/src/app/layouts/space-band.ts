import type { CSSProperties } from "react"
import type { Household } from "@/features/households/api/households"

// En un hogar, la banda oscura es igual para todos (contraste seguro) y la línea lleva el color propio
const HOUSEHOLD_BAND_CLASS = "bg-space-band border-b-2"

const householdLine = (household: Household | undefined): CSSProperties | undefined =>
  household && { borderBottomColor: household.color }

export { HOUSEHOLD_BAND_CLASS, householdLine }
