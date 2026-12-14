import { PERSONAL, spacePath } from "@/config/paths"
import type { IncomeKind } from "@/features/income/api/income"

const INCOME_PATH = spacePath(PERSONAL, "income")

// Con el tipo ya elegido, el alta salta el primer paso
const newIncomePath = (kind?: IncomeKind) => (kind ? `${INCOME_PATH}/new?${new URLSearchParams({ kind })}` : `${INCOME_PATH}/new`)

export { INCOME_PATH, newIncomePath }
