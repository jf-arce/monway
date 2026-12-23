import { Pencil } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"
import { IconTile } from "@/components/reui/icon-tile"
import { EXPENSE_IMAGE } from "@/features/recurring-expenses/constants"

// El recuadro de la fila como botón. Con mouse o teclado el lápiz aparece encima; con el dedo queda fijo en la esquina
function ImageButton({ to, name, children }: { to: string; name: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      aria-label={EXPENSE_IMAGE.buttonAria(name)}
      className="group/image relative -m-0.5 flex size-11 items-center justify-center rounded-lg border border-transparent outline-none focus-visible:border-ring"
    >
      <IconTile>{children}</IconTile>
      <span
        aria-hidden
        className="absolute inset-0.5 flex items-center justify-center rounded-md bg-black/60 text-white opacity-0 transition-opacity group-hover/image:opacity-100 group-focus-visible/image:opacity-100 pointer-coarse:inset-auto pointer-coarse:right-0 pointer-coarse:bottom-0 pointer-coarse:size-4.5 pointer-coarse:rounded-full pointer-coarse:bg-foreground pointer-coarse:text-background pointer-coarse:opacity-100"
      >
        <Pencil className="size-4 pointer-coarse:size-2.5" />
      </span>
    </Link>
  )
}

export { ImageButton }
