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

export { CREATE_HOUSEHOLD, DEFAULT_HOUSEHOLD_COLOR, HOUSEHOLD_COLORS, HOUSEHOLD_NAME_MAX_LENGTH, memberCount, NO_ACCESS, SPACE_TEXT }
