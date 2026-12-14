import { Link } from "react-router"
import { IconTile } from "@/components/reui/icon-tile"
import { INCOME_FORM, KIND_DESCRIPTIONS, KIND_ICONS, KIND_LABELS, KINDS } from "@/features/income/constants"

// Primer paso del alta: el tipo se elige antes de ver los datos
function KindPicker({ pathFor }: { pathFor: (kind: (typeof KINDS)[number]) => string }) {
  return (
    <nav aria-label={INCOME_FORM.pickKind}>
      <ul className="flex flex-col gap-2">
        {KINDS.map((kind) => {
          const Icon = KIND_ICONS[kind]
          return (
            <li key={kind}>
              <Link
                to={pathFor(kind)}
                replace
                className="flex min-h-11 items-center gap-3 rounded-xl border p-3 outline-none transition-colors hover:bg-muted/50 focus-visible:border-ring"
              >
                <IconTile>
                  <Icon aria-hidden />
                </IconTile>
                <span className="flex flex-col">
                  <span className="font-medium">{KIND_LABELS[kind]}</span>
                  <span className="text-sm text-muted-foreground">{KIND_DESCRIPTIONS[kind]}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export { KindPicker }
