import { cn } from "cn"
import { DAILY } from "@/features/expenses/constants"
import { formatAmount } from "@/lib/money"

type BreakdownItem = { id: string; name: string; cents: number; percent: number }

// De mayor a menor: cada tramo de la barra es un poco más claro, y la lista de abajo dice el nombre y el porcentaje
const SHADES = ["bg-primary", "bg-primary/70", "bg-primary/45", "bg-primary/30", "bg-muted-foreground/40"]

function CategoryBreakdown({ items }: { items: readonly BreakdownItem[] }) {
  if (items.length === 0) return null

  return (
    <section aria-label={DAILY.byCategory} className="flex flex-col gap-3">
      <h2 className="text-sm text-muted-foreground">{DAILY.byCategory}</h2>
      <div aria-hidden className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        {items.map((item, index) => (
          <span key={item.id} className={cn("h-full", SHADES[index])} style={{ width: `${item.percent}%` }} />
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        {items.map((item, index) => (
          <li key={item.id} className="flex items-center gap-2">
            <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", SHADES[index])} />
            <span className="min-w-0 flex-1 truncate">{item.name}</span>
            <span className="text-muted-foreground tabular-nums">{item.percent} %</span>
            <span className="w-28 text-right tabular-nums">{formatAmount(item.cents)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export { CategoryBreakdown }
export type { BreakdownItem }
