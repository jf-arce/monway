import { useLocation } from "react-router"
import { type NavItem, NAV_ENTRIES } from "@/config/navigation"
import { sectionOf, spacePath } from "@/config/paths"
import { useSpace } from "@/hooks/use-space"

function useNavItems(): NavItem[] {
  const space = useSpace()
  const section = sectionOf(useLocation().pathname)
  // Hogar no está en la navegación: se llega desde Más
  const current = section === "members" ? "more" : section

  return NAV_ENTRIES[space.kind].map((entry) => ({
    ...entry,
    path: spacePath(space, entry.section),
    isActive: entry.section === current,
  }))
}

export { useNavItems }
