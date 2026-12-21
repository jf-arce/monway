import { Link, useLocation } from "react-router"
import { Overlay } from "@/components/overlay"
import { IconTile } from "@/components/reui/icon-tile"
import { EXPENSE_KIND_PICKER } from "@/config/expense-kinds"
import { withNew, withoutNew } from "@/config/paths"
import { useRouteOverlay } from "@/hooks/use-route-overlay"
import { cn } from "@/lib/utils"

// Cada opción reemplaza este diálogo por el alta, sobre la misma pantalla
function ExpenseKindOverlay() {
  const { pathname, search } = useLocation()
  const overlay = useRouteOverlay({ pathname, search: withoutNew(search) }, { replace: true })

  return (
    <Overlay {...overlay.props} title={EXPENSE_KIND_PICKER.title}>
      <ul className="flex flex-col gap-3">
        {EXPENSE_KIND_PICKER.options.map(({ kind, label, description, examples, icon: Icon, isMain }) => (
          <li key={kind}>
            <Link
              to={{ pathname, search: withNew(search, kind) }}
              replace
              className={cn(
                "flex min-h-11 items-start gap-3 rounded-xl border p-4 outline-none transition-colors hover:border-primary/40 hover:bg-primary/10 focus-visible:border-ring",
                isMain && "border-primary/40 bg-primary/5",
              )}
            >
              <IconTile>
                <Icon aria-hidden />
              </IconTile>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium">{label}</span>
                <span className="text-sm">{description}</span>
                <span className="text-sm text-muted-foreground">{examples}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Overlay>
  )
}

export { ExpenseKindOverlay }
