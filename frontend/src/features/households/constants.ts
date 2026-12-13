import type { components } from "@/api/schema"

type Role = components["schemas"]["Role"]

const DEFAULT_HOUSEHOLD_COLOR = "#3DDC84"

// Mismo máximo que el nombre del hogar en el backend
const HOUSEHOLD_NAME_MAX_LENGTH = 80

const HOUSEHOLD_COLORS = [
  { name: "Verde", value: "#3DDC84" },
  { name: "Turquesa", value: "#2DD4BF" },
  { name: "Celeste", value: "#38BDF8" },
  { name: "Violeta", value: "#A78BFA" },
  { name: "Rosa", value: "#F472B6" },
  { name: "Rojo", value: "#F87171" },
  { name: "Naranja", value: "#FB923C" },
  { name: "Amarillo", value: "#FACC15" },
]

const CREATE_HOUSEHOLD = {
  title: "Crear hogar",
  name: "Nombre",
  namePlaceholder: "Casa, Depto, Familia",
  nameRequired: "Escribí el nombre del hogar.",
  nameTooLong: `Usá hasta ${HOUSEHOLD_NAME_MAX_LENGTH} caracteres.`,
  color: "Color",
  customColor: "Otro color",
  invalidColor: "Elegí un color.",
  preview: "Así se va a ver",
  submit: "Crear hogar",
  cancel: "Cancelar",
  created: "Hogar creado",
  failed: "No pudimos crear el hogar. Revisá los datos y probá de nuevo.",
  unexpected: "No pudimos conectarnos. Probá de nuevo en un rato.",
}

const EDIT_HOUSEHOLD = {
  title: "Editar hogar",
  submit: "Guardar cambios",
  saved: "Cambios guardados",
  failed: "No pudimos guardar los cambios. Revisá los datos y probá de nuevo.",
}

const INVITE_LINK = {
  label: "Enlace de invitación",
  copy: "Copiar",
  copied: "Copiado",
  copySuccess: "Enlace copiado",
  copyError: "No pudimos copiar el enlace. Copialo a mano.",
  qrLabel: "Código QR de la invitación",
  expiration: (date: string, time: string) => `Vence el ${date} ${time}`,
}

const ROLE_LABELS: Record<Role, string> = {
  owner: "Dueño",
  admin: "Administrador",
  member: "Miembro",
  viewer: "Solo lectura",
}

const HOUSEHOLD_SCREEN = {
  title: "Hogar",
  edit: "Editar",
  yourRole: "Tu rol",
}

const MEMBERS = {
  title: "Miembros",
  detail: "Miembro",
  you: "Vos",
  loadFailed: "No pudimos cargar los miembros.",
  retry: "Reintentar",
}

const CHANGEABLE_ROLES = [
  { value: "admin", description: "Edita el hogar, invita personas y anula invitaciones." },
  { value: "member", description: "Ve y carga los gastos del hogar." },
  { value: "viewer", description: "Solo ve los gastos del hogar." },
] as const

const MEMBER_PANEL = {
  role: "Rol",
  save: "Guardar rol",
  saved: "Rol actualizado",
  remove: "Quitar del hogar",
  confirmRemove: (name: string) => `¿Quitar a ${name} del hogar? Pierde el acceso enseguida.`,
  confirm: "Quitar",
  cancel: "Cancelar",
  removed: "Se quitó a la persona del hogar",
  failed: "No pudimos hacer el cambio. Probá de nuevo.",
}

const LEAVE_HOUSEHOLD = {
  action: "Salir del hogar",
  confirm: (name: string) => `¿Salir de ${name}? Dejás de ver sus datos y para volver te tienen que invitar de nuevo.`,
  confirmButton: "Salir",
  cancel: "Cancelar",
  left: "Saliste del hogar",
  failed: "No pudimos sacarte del hogar. Probá de nuevo.",
  ownerWithAdmins: "Sos el Dueño: para salir, antes transferí el hogar a un Administrador.",
  ownerWithoutAdmins: "Sos el Dueño: para salir, antes nombrá a un Administrador desde la lista de miembros y transferile el hogar.",
}

const TRANSFER_HOUSEHOLD = {
  title: "Transferir el hogar",
  action: "Transferir el hogar",
  description: "El Administrador que elijas pasa a ser Dueño y vos quedás como Administrador.",
  choose: "Nuevo Dueño",
  submit: "Transferir",
  noAdmins: "No hay Administradores. Nombrá a uno desde la lista de miembros.",
  done: "Hogar transferido",
  failed: "No pudimos transferir el hogar. Probá de nuevo.",
}

const DELETE_HOUSEHOLD = {
  title: "Eliminar el hogar",
  action: "Eliminar el hogar",
  warning: "Se borra el hogar y se pierde el acceso de todos los miembros. No se puede deshacer.",
  confirmLabel: (name: string) => `Escribí ${name} para confirmar`,
  submit: "Eliminar para siempre",
  done: "Hogar eliminado",
  failed: "No pudimos eliminar el hogar. Probá de nuevo.",
}

const INVITE = {
  title: "Invitar miembros",
  action: "Invitar",
  role: "Rol de la persona",
  generate: "Generar enlace",
  generated: "Enlace listo. Compartilo con la persona: sirve una sola vez y vence en 48 horas.",
  approval: "Cuando entre, el Dueño tiene que aprobarla.",
  done: "Listo",
  failed: "No pudimos generar el enlace. Probá de nuevo.",
  openTitle: "Invitaciones abiertas",
  empty: "No hay invitaciones abiertas.",
  revoke: "Anular",
  revoked: "Invitación anulada",
  revokeFailed: "No pudimos anular la invitación. Probá de nuevo.",
  loadFailed: "No pudimos cargar las invitaciones.",
  retry: "Reintentar",
  by: (name: string) => `por ${name}`,
  expires: (when: string) => `vence ${when}`,
}

const INVITE_SCREEN = {
  heading: (household: string) => `Te invitaron a ${household}`,
  invitedBy: (name: string, role: string) => `${name} te invitó como ${role}.`,
  invitedAs: (role: string) => `Te invitaron como ${role}.`,
  expires: (when: string) => `La invitación vence ${when}.`,
  signIn: "Iniciar sesión",
  signUp: "Crear cuenta",
  signInHint: "Para aceptar, ingresá o creá tu cuenta.",
  accept: "Aceptar invitación",
  acceptFailed: "No pudimos aceptar la invitación. Probá de nuevo.",
  pendingTitle: "Esperando aprobación",
  pending: (household: string) => `Ya pediste entrar a ${household}. El Dueño tiene que aprobarte, y ahí vas a verlo en tu menú.`,
  memberTitle: (household: string) => `Ya sos parte de ${household}`,
  goToHousehold: "Ir al hogar",
  goHome: "Ir a Inicio",
  notFoundTitle: "No encontramos esa invitación",
  notFound: "Revisá que el enlace esté completo o pedí uno nuevo.",
  goneTitle: "Esta invitación ya no sirve",
  gone: "Venció o ya la usó otra persona. Pedile a quien te invitó que genere otra.",
  loadFailed: "No pudimos cargar la invitación.",
  retry: "Reintentar",
}

const PENDING_MEMBERS = {
  title: "Por aprobar",
  verified: "Email verificado",
  unverified: "Email sin verificar",
  warning: "Aprobá solo si sabés quién es.",
  approve: "Aprobar",
  reject: "Rechazar",
  approved: "Persona aprobada",
  rejected: "Solicitud rechazada",
  failed: "No pudimos hacer el cambio. Probá de nuevo.",
  ownerOnly: "Solo el Dueño aprueba o rechaza.",
}

const ACTION_ERRORS = {
  forbidden: "Ya no tenés permiso para hacer esto.",
  conflict: "Algo cambió en el hogar. Actualizá la pantalla y probá de nuevo.",
}

const SPACE_TEXT = {
  switch: "Espacio activo",
  personal: "Personal",
  personalHint: "Solo vos",
  household: "Hogar",
  loadFailed: "No pudimos cargar tus hogares",
  retry: "Reintentar",
  inviteMembers: "Invitar miembros",
  householdSettings: "Configuración del hogar",
}

const memberCount = (count: number) => `${count} ${count === 1 ? "miembro" : "miembros"} · gastos compartidos`

const NO_ACCESS = {
  title: "No encontramos ese hogar",
  description: "Puede que no exista o que ya no seas parte.",
  action: "Ir a Personal",
}

export {
  ACTION_ERRORS,
  CHANGEABLE_ROLES,
  CREATE_HOUSEHOLD,
  DELETE_HOUSEHOLD,
  DEFAULT_HOUSEHOLD_COLOR,
  EDIT_HOUSEHOLD,
  HOUSEHOLD_COLORS,
  HOUSEHOLD_NAME_MAX_LENGTH,
  HOUSEHOLD_SCREEN,
  INVITE,
  INVITE_LINK,
  INVITE_SCREEN,
  LEAVE_HOUSEHOLD,
  MEMBER_PANEL,
  MEMBERS,
  memberCount,
  NO_ACCESS,
  PENDING_MEMBERS,
  ROLE_LABELS,
  SPACE_TEXT,
  TRANSFER_HOUSEHOLD,
}
export type { Role }
