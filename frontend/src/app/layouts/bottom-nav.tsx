import { Plus } from "lucide-react"
import { Link, useLocation } from "react-router"
import { buttonVariants } from "@/components/ui/button"
import { NAV_TEXT, type NavItem } from "@/config/navigation"
import { withNew } from "@/config/paths"
import { useNavItems } from "@/hooks/use-nav-items"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"

function BottomNavLink({ path, label, icon: Icon, isActive }: NavItem) {
  return (
    <Link
      to={path}
      aria-current={isActive ? "page" : undefined}
      className="group pressable relative flex h-full flex-col items-center justify-center gap-1 border border-transparent text-xs text-muted-foreground outline-none focus-visible:border-ring aria-[current=page]:font-semibold aria-[current=page]:text-primary"
    >
      <span className="absolute top-0 hidden h-0.5 w-8 rounded-full bg-primary group-aria-[current=page]:block" />
      <Icon className="size-5" />
      {label}
    </Link>
  )
}

function BottomNav() {
  const items = useNavItems("bottom")
  const canAddExpense = useCanAddExpense()
  const { pathname, search } = useLocation()
  // El botón de cargar queda en el medio
  const middle = items.length / 2

  return (
    <nav aria-label={NAV_TEXT.main} className="fixed inset-x-0 bottom-0 z-10 border-t bg-card pb-[env(safe-area-inset-bottom)]">
      <div className="grid h-16 grid-cols-5 items-center">
        {items.slice(0, middle).map((item) => (
          <BottomNavLink key={item.path} {...item} />
        ))}
        {canAddExpense ? (
          <Link
            to={{ pathname, search: withNew(search, "expense") }}
            aria-label={NAV_TEXT.addExpense}
            className={buttonVariants({ size: "icon", className: "justify-self-center rounded-full" })}
          >
            <Plus className="size-5" />
          </Link>
        ) : (
          <span />
        )}
        {items.slice(middle).map((item) => (
          <BottomNavLink key={item.path} {...item} />
        ))}
      </div>
    </nav>
  )
}

export { BottomNav }
