import { Link } from "react-router"
import { Badge } from "@/components/reui/badge"
import { IconTile } from "@/components/reui/icon-tile"
import { CREATABLE_KINDS, KIND_LABELS, PAYMENT_METHOD_FORM, PAYMENT_METHODS } from "@/features/payment-methods/constants"
import type { PaymentMethod } from "@/features/payment-methods/api/payment-methods"
import { KIND_ICONS } from "@/features/payment-methods/components/method-icon"

type KindCardsProps = {
  methods: readonly PaymentMethod[]
  // Ruta del alta con el tipo ya elegido
  pathFor: (kind: (typeof CREATABLE_KINDS)[number]) => string
}

// Una card por tipo para empezar a cargar: el efectivo se prende desde su fila en la lista
function KindCards({ methods, pathFor }: KindCardsProps) {
  return (
    <ul className="grid grid-cols-1 gap-3 @xl:grid-cols-3">
      {CREATABLE_KINDS.map((kind) => {
        const Icon = KIND_ICONS[kind]
        const count = methods.filter((method) => method.kind === kind).length
        return (
          <li key={kind}>
            <Link
              to={pathFor(kind)}
              className="flex h-full min-h-11 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground outline-none transition-colors hover:border-primary/40 hover:bg-primary/10 focus-visible:border-ring"
            >
              <span className="flex items-center gap-3">
                <IconTile>
                  <Icon aria-hidden />
                </IconTile>
                <span className="font-medium">{KIND_LABELS[kind].tab}</span>
              </span>
              <span className="text-sm text-muted-foreground">{PAYMENT_METHOD_FORM.kindHelp[kind]}</span>
              {count > 0 && (
                <Badge variant="secondary" size="xl" radius="full" className="mt-auto tabular-nums">
                  {PAYMENT_METHODS.loaded(count)}
                </Badge>
              )}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export { KindCards }
