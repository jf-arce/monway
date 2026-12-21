import { useLocation } from "react-router"
import { type NavItem, NAV_ENTRIES, SIDEBAR_ENTRIES } from "@/config/navigation"
import { sectionOf, spacePath } from "@/config/paths"
import { useSpace } from "@/hooks/use-space"

function useNavItems(variant: "sidebar" | "bottom"): NavItem[] {
  const space = useSpace()
  const section = sectionOf(useLocation().pathname)
  const entries = variant === "sidebar" ? SIDEBAR_ENTRIES : NAV_ENTRIES
  // Lo que no tiene lugar propio en la barra inferior se abre desde Más
  const hasOwnPlace = entries[space.kind].some((entry) => entry.section === section)
  const current = section && variant === "bottom" && !hasOwnPlace ? "more" : section

  return entries[space.kind].map((entry) => ({
    ...entry,
    path: spacePath(space, entry.section),
    isActive: entry.section === current,
  }))
}

export { useNavItems }
