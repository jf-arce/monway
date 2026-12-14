import { Plus } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { NAV_TEXT, type NavItem } from "@/config/navigation"
import { useNavItems } from "@/hooks/use-nav-items"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"

function BottomNavLink({ path, label, icon: Icon, isActive }: NavItem) {
  return (
    <Link
      to={path}
      aria-current={isActive ? "page" : undefined}
      className="group relative flex h-full flex-col items-center justify-center gap-1 border border-transparent text-xs text-muted-foreground outline-none focus-visible:border-ring aria-[current=page]:font-semibold aria-[current=page]:text-primary"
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
  // El botón de cargar queda en el medio
  const middle = items.length / 2

  return (
    <nav aria-label={NAV_TEXT.main} className="fixed inset-x-0 bottom-0 z-10 border-t bg-card pb-[env(safe-area-inset-bottom)]">
      <div className="grid h-16 grid-cols-5 items-center">
        {items.slice(0, middle).map((item) => (
          <BottomNavLink key={item.path} {...item} />
        ))}
        {canAddExpense ? (
          <Button size="icon" aria-label={NAV_TEXT.addExpense} className="justify-self-center rounded-full">
            <Plus className="size-5" />
          </Button>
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
