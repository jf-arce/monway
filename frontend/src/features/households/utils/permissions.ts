import type { Role } from "@/features/households/constants"

// Solo oculta botones: el backend es el que decide
const canEditHousehold = (role: Role) => role === "owner" || role === "admin"

export { canEditHousehold }
