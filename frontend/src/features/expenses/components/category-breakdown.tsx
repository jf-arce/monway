import { cn } from "cn"
import { Check, ChevronDown } from "lucide-react"
import { type FocusEvent, type PointerEvent, type ReactNode, useId, useState } from "react"
import { DAILY } from "@/features/expenses/constants"
import { formatAmount } from "@/lib/money"

type BreakdownItem = {
  id: string
  name: string
  cents: number
  percent: number
  // Lo que junta "Resto"
  rest?: readonly BreakdownItem[]
}

// En orden de mayor a menor, y gris para "Resto". La lista dice nombre y porcentaje: el color no va solo
const COLORS = [
  { fill: "bg-chart-1", hover: "hover:bg-chart-1/15" },
  { fill: "bg-chart-2", hover: "hover:bg-chart-2/15" },
  { fill: "bg-chart-3", hover: "hover:bg-chart-3/15" },
  { fill: "bg-chart-4", hover: "hover:bg-chart-4/15" },
  { fill: "bg-muted-foreground/40", hover: "hover:bg-muted-foreground/15" },
]

const ROW =
  "flex min-h-11 w-full items-center gap-2 rounded-md border border-transparent px-1 text-left outline-none transition-colors focus-visible:border-ring"

type RowProps = { item: BreakdownItem; color: string | undefined; children?: ReactNode }

function RowContent({ item, color, selected, children }: RowProps & { selected?: boolean }) {
  return (
    <>
      <span aria-hidden className="flex size-4 shrink-0 items-center justify-center">
        {selected ? <Check className="size-4 text-primary" /> : <span className={cn("size-2.5 rounded-full", color)} />}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-1 leading-tight wrap-anywhere">
        {item.name}
        {children}
      </span>
      <span className="text-muted-foreground tabular-nums">{item.percent} %</span>
      <span className="min-w-20 shrink-0 text-right tabular-nums sm:w-28">{formatAmount(item.cents)}</span>
    </>
  )
}

type CategoryBreakdownProps = {
  items: readonly BreakdownItem[]
  // Las categorías por las que se está filtrando la lista
  selected: readonly string[]
  onToggle: (categoryId: string) => void
}

function CategoryBreakdown({ items, selected, onToggle }: CategoryBreakdownProps) {
  const [expanded, setExpanded] = useState(false)
  const listId = useId()
  // El tramo de la fila que tiene el mouse o el foco del teclado
  const [pointed, setPointed] = useState<number | null>(null)
  if (items.length === 0) return null

  const isSelected = (item: BreakdownItem): boolean =>
    selected.includes(item.id) || (item.rest?.some(isSelected) ?? false)
  const dimmed = (item: BreakdownItem) => selected.length > 0 && !isSelected(item)

  // Con el dedo no hay a qué apuntar: quedaría resaltado después de tocar
  const pointing = (index: number) => ({
    onPointerEnter: (event: PointerEvent) => event.pointerType !== "touch" && setPointed(index),
    onPointerLeave: () => setPointed(null),
    onFocus: (event: FocusEvent) => event.currentTarget.matches(":focus-visible") && setPointed(index),
    onBlur: () => setPointed(null),
  })

  const categoryRow = (item: BreakdownItem, index: number) => (
    <li key={item.id}>
      <button
        type="button"
        aria-pressed={selected.includes(item.id)}
        className={cn(ROW, COLORS[index]?.hover, dimmed(item) && "text-muted-foreground")}
        onClick={() => onToggle(item.id)}
        {...pointing(index)}
      >
        <RowContent item={item} color={COLORS[index]?.fill} selected={selected.includes(item.id)} />
      </button>
    </li>
  )

  return (
    <section aria-label={DAILY.byCategory} className="flex flex-col gap-2">
      <h2 className="text-sm text-muted-foreground">{DAILY.byCategory}</h2>
      <div aria-hidden className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        {items.map((item, index) => (
          <span
            key={item.id}
            className={cn(
              "h-full transition-opacity",
              COLORS[index]?.fill,
              (pointed === null ? dimmed(item) : pointed !== index) && "opacity-30",
            )}
            style={{ width: `${item.percent}%` }}
          />
        ))}
      </div>
      <ul id={listId} className="grid grid-cols-1 gap-x-6 text-sm sm:grid-cols-2">
        {items.flatMap((item, index) => {
          const { rest } = item
          if (!rest) return [categoryRow(item, index)]
          // Plegada, igual se ven las que se están filtrando
          const shown = expanded ? rest : rest.filter(isSelected)
          return [
            <li key={item.id}>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={listId}
                className={cn(ROW, COLORS[index]?.hover, dimmed(item) && "text-muted-foreground")}
                onClick={() => setExpanded(!expanded)}
                {...pointing(index)}
              >
                <RowContent item={item} color={COLORS[index]?.fill}>
                  <ChevronDown aria-hidden className={cn("size-4 shrink-0 transition-transform", expanded && "rotate-180")} />
                </RowContent>
              </button>
            </li>,
            ...shown.map((other) => categoryRow(other, index)),
          ]
        })}
      </ul>
    </section>
  )
}

export { CategoryBreakdown }
export type { BreakdownItem }
