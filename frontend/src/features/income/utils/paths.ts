import { PERSONAL, spacePath } from "@/config/paths"
import type { IncomeKind } from "@/features/income/api/income"

const INCOME_PATH = spacePath(PERSONAL, "income")

// Con el tipo ya elegido, el alta salta el primer paso
// `base` es la pantalla de ingresos: la propia o el paso 3 de Primeros pasos
const newIncomePath = (kind?: IncomeKind, base = INCOME_PATH) => (kind ? `${base}/new?${new URLSearchParams({ kind })}` : `${base}/new`)

export { INCOME_PATH, newIncomePath }
