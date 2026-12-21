import { Ellipsis, Pencil, Trash2 } from "lucide-react"
import { useState } from "react"
import { Link, type To } from "react-router"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ACTIONS } from "@/config/actions"

type ActionsMenuProps = {
  // De qué es el menú, para quien no ve la pantalla
  name: string
  editTo: To
  removal: { title: string; description: string; error: string; onConfirm: () => Promise<void> }
  className?: string
}

// El menú "⋯" de una fila o una card, con Editar y Eliminar
function ActionsMenu({ name, editTo, removal, className }: ActionsMenuProps) {
  const [confirming, setConfirming] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon" className={className} />}
          aria-label={ACTIONS.options(name)}
        >
          <Ellipsis className="size-5" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem render={<Link to={editTo} />}>
            <Pencil />
            {ACTIONS.edit}
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setConfirming(true)}>
            <Trash2 />
            {ACTIONS.remove}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={removal.title}
        description={removal.description}
        confirmLabel={ACTIONS.remove}
        cancelLabel={ACTIONS.cancel}
        onConfirm={removal.onConfirm}
        errorMessage={() => removal.error}
      />
    </>
  )
}

export { ActionsMenu }
