import type { IncomeSource } from "@/features/income/api/income"
import { KIND_LABELS } from "@/features/income/constants"

// "Sueldo" o, si tiene nombre, "Sueldo · Empresa"
function incomeTitle(income: IncomeSource) {
  const label = KIND_LABELS[income.kind]
  return income.name === "" ? label : `${label} · ${income.name}`
}

export { incomeTitle }
