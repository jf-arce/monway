import { useLocation } from "react-router"
import { type NavItem, NAV_ENTRIES, SIDEBAR_ENTRIES } from "@/config/navigation"
import { sectionOf, spacePath } from "@/config/paths"
import { useSpace } from "@/hooks/use-space"

function useNavItems(variant: "sidebar" | "bottom"): NavItem[] {
  const space = useSpace()
  const section = sectionOf(useLocation().pathname)
  // En la barra inferior, Hogar y Medios de pago no tienen lugar propio: se llega desde Más
  const current = variant === "bottom" && (section === "members" || section === "payment-methods") ? "more" : section
  const entries = variant === "sidebar" ? SIDEBAR_ENTRIES : NAV_ENTRIES

  return entries[space.kind].map((entry) => ({
    ...entry,
    path: spacePath(space, entry.section),
    isActive: entry.section === current,
  }))
}

export { useNavItems }
