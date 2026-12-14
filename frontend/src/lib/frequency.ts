import type { components } from "@/api/schema"

type Frequency = components["schemas"]["Frequency"]

const FREQUENCIES = [
  "weekly",
  "biweekly",
  "monthly",
  "bimonthly",
  "quarterly",
  "semiannual",
  "annual",
] as const satisfies readonly Frequency[]

const FREQUENCY_LABELS: Record<Frequency, string> = {
  weekly: "Semanal",
  biweekly: "Quincenal",
  monthly: "Mensual",
  bimonthly: "Bimestral",
  quarterly: "Trimestral",
  semiannual: "Semestral",
  annual: "Anual",
}

export { FREQUENCIES, FREQUENCY_LABELS }
export type { Frequency }
