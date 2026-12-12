const DEFAULT_HOUSEHOLD_COLOR = "#3DDC84"

const SPACE_TEXT = {
  switch: "Espacio activo",
  personal: "Personal",
  personalHint: "Solo vos",
  household: "Hogar",
  loadFailed: "No pudimos cargar tus hogares",
  retry: "Reintentar",
}

const memberCount = (count: number) => `${count} ${count === 1 ? "miembro" : "miembros"} · gastos compartidos`

const NO_ACCESS = {
  title: "No encontramos ese hogar",
  description: "Puede que no exista o que ya no seas parte.",
  action: "Ir a Personal",
}

export { DEFAULT_HOUSEHOLD_COLOR, memberCount, NO_ACCESS, SPACE_TEXT }
