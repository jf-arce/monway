import { Plus } from "lucide-react"
import { NavLink } from "react-router"
import { Button } from "@/components/ui/button"
import { NAV_ITEMS, NAV_TEXT, type NavItem } from "@/config/navigation"
import { paths } from "@/config/paths"

// El botón de cargar queda en el medio
const MIDDLE = NAV_ITEMS.length / 2

function BottomNavLink({ path, label, icon: Icon }: NavItem) {
  return (
    <NavLink
      to={path}
      end={path === paths.home}
      className="group relative flex h-full flex-col items-center justify-center gap-1 border border-transparent text-xs text-muted-foreground outline-none focus-visible:border-ring aria-[current=page]:font-semibold aria-[current=page]:text-primary"
    >
      <span className="absolute top-0 hidden h-0.5 w-8 rounded-full bg-primary group-aria-[current=page]:block" />
      <Icon className="size-5" />
      {label}
    </NavLink>
  )
}

function BottomNav() {
  return (
    <nav aria-label={NAV_TEXT.main} className="fixed inset-x-0 bottom-0 z-10 border-t bg-card pb-[env(safe-area-inset-bottom)]">
      <div className="grid h-16 grid-cols-5 items-center">
        {NAV_ITEMS.slice(0, MIDDLE).map((item) => (
          <BottomNavLink key={item.path} {...item} />
        ))}
        <Button size="icon" aria-label={NAV_TEXT.addExpense} className="justify-self-center rounded-full">
          <Plus className="size-5" />
        </Button>
        {NAV_ITEMS.slice(MIDDLE).map((item) => (
          <BottomNavLink key={item.path} {...item} />
        ))}
      </div>
    </nav>
  )
}

export { BottomNav }
