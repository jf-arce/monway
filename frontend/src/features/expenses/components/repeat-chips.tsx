import { Link, type To } from "react-router"
import { RotateCw } from "lucide-react"
import { DAILY } from "@/features/expenses/constants"

type RepeatChip = { id: string; name: string; to: To }

// Los gastos que más se cargan, para volver a cargarlos con el foco en el monto
function RepeatChips({ chips }: { chips: readonly RepeatChip[] }) {
  if (chips.length === 0) return null

  return (
    <section aria-label={DAILY.repeatTitle} className="mt-2 flex flex-wrap items-center gap-2 border-t pt-3">
      <h2 className="mr-1 text-sm text-muted-foreground">{DAILY.repeatTitle}</h2>
      <ul className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <li key={chip.id}>
            <Link
              to={chip.to}
              aria-label={DAILY.repeatAria(chip.name)}
              className="inline-flex h-(--input-button-height) items-center gap-1.5 rounded-full border px-4 text-sm outline-none transition-[color,background-color,border-color,scale] hover:border-primary/40 hover:bg-primary/10 focus-visible:border-ring pressable"
            >
              <RotateCw aria-hidden className="size-4" />
              {chip.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export { RepeatChips }
export type { RepeatChip }
