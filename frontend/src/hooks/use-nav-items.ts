import { type NavItem, NAV_ENTRIES } from "@/config/navigation"
import { spacePath } from "@/config/paths"
import { useSpace } from "@/hooks/use-space"

function useNavItems(): NavItem[] {
  const space = useSpace()
  return NAV_ENTRIES[space.kind].map((entry) => ({ ...entry, path: spacePath(space, entry.section) }))
}

export { useNavItems }
