import { Building2, Heart, House, KeyRound, type LucideIcon, Sprout, Tent, TreePine, Users } from "lucide-react"
import type { Household } from "@/features/households/api/households"

const HOUSEHOLD_ICONS: Record<Household["icon"], LucideIcon> = {
  house: House,
  "building-2": Building2,
  users: Users,
  heart: Heart,
  "tree-pine": TreePine,
  "key-round": KeyRound,
  tent: Tent,
  sprout: Sprout,
}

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

export { DEFAULT_HOUSEHOLD_COLOR, HOUSEHOLD_ICONS, memberCount, NO_ACCESS, SPACE_TEXT }
