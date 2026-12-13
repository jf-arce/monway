import type { ChangeableRole } from "@/features/households/api/households"
import type { Role } from "@/features/households/constants"

// Solo oculta botones: el backend es el que decide
const canEditHousehold = (role: Role) => role === "owner" || role === "admin"

const canInvite = canEditHousehold

// Un Administrador no suma Administradores: solo el Dueño
const invitableRoles = (role: Role): ChangeableRole[] =>
  role === "owner" ? ["admin", "member", "viewer"] : canInvite(role) ? ["member", "viewer"] : []

export { canEditHousehold, canInvite, invitableRoles }
