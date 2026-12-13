import type { ChangeableRole, Member } from "@/features/households/api/households"
import type { Role } from "@/features/households/constants"

// Solo oculta botones: el backend es el que decide
const canEditHousehold = (role: Role) => role === "owner" || role === "admin"

const canInvite = canEditHousehold

// Aprobar personas, transferir y eliminar el hogar
const canManageHousehold = (role: Role) => role === "owner"

// Cambiar el rol o quitar: solo el Dueño, y no sobre sí mismo
const canManageMember = (role: Role, member: Member) =>
  canManageHousehold(role) && member.role !== "owner" && member.status === "active"

// Un Administrador no suma Administradores: solo el Dueño
const invitableRoles = (role: Role): ChangeableRole[] =>
  role === "owner" ? ["admin", "member", "viewer"] : canInvite(role) ? ["member", "viewer"] : []

export { canEditHousehold, canInvite, canManageHousehold, canManageMember, invitableRoles }
