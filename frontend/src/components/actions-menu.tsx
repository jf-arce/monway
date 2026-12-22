import { Ellipsis, type LucideIcon, Pencil, Trash2 } from "lucide-react"
import { useState } from "react"
import { Link, type To } from "react-router"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ACTIONS } from "@/config/actions"
import { useIsCompact } from "@/hooks/use-mobile"

type ActionsMenuProps = {
  // De qué es el menú, para quien no ve la pantalla
  name: string
  editTo: To
  removal: { title: string; description: string; error: string; onConfirm: () => Promise<void> }
  className?: string
  // Acciones propias de esa pantalla, entre Editar y Eliminar
  extras?: readonly ExtraAction[]
}

type ExtraAction = { label: string; icon: LucideIcon; onSelect: () => void } | { label: string; icon: LucideIcon; to: To }

type RemovalDialogProps = {
  removal: ActionsMenuProps["removal"]
  open: boolean
  onOpenChange: (open: boolean) => void
}

function RemovalDialog({ removal, open, onOpenChange }: RemovalDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={removal.title}
      description={removal.description}
      confirmLabel={ACTIONS.remove}
      cancelLabel={ACTIONS.cancel}
      onConfirm={removal.onConfirm}
      errorMessage={() => removal.error}
    />
  )
}

// El menú "⋯" de una fila o una card, con Editar y Eliminar
function ActionsMenu({ name, editTo, removal, className, extras = [] }: ActionsMenuProps) {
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
          {extras.map((extra) => (
            <DropdownMenuItem
              key={extra.label}
              {...("to" in extra ? { render: <Link to={extra.to} /> } : { onClick: extra.onSelect })}
            >
              <extra.icon />
              {extra.label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem variant="destructive" onClick={() => setConfirming(true)}>
            <Trash2 />
            {ACTIONS.remove}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <RemovalDialog removal={removal} open={confirming} onOpenChange={setConfirming} />
    </>
  )
}

// Las acciones a la vista; en celular no entran con 44 px cada una y van en el menú
function RowActions(props: ActionsMenuProps) {
  const isCompact = useIsCompact()
  const [confirming, setConfirming] = useState(false)
  const { name, editTo, removal, extras = [] } = props
  if (isCompact) return <ActionsMenu {...props} />

  return (
    <span className="flex justify-end gap-1">
      <Link to={editTo} aria-label={ACTIONS.editName(name)} title={ACTIONS.edit} className={buttonVariants({ variant: "ghost", size: "icon" })}>
        <Pencil aria-hidden />
      </Link>
      {extras.map((extra) =>
        "to" in extra ? (
          <Link
            key={extra.label}
            to={extra.to}
            aria-label={`${extra.label}: ${name}`}
            title={extra.label}
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <extra.icon aria-hidden />
          </Link>
        ) : (
          <Button
            key={extra.label}
            variant="ghost"
            size="icon"
            aria-label={`${extra.label}: ${name}`}
            title={extra.label}
            onClick={extra.onSelect}
          >
            <extra.icon aria-hidden />
          </Button>
        ),
      )}
      <Button
        variant="ghost"
        size="icon"
        title={ACTIONS.remove}
        aria-label={ACTIONS.removeName(name)}
        className="text-destructive hover:text-destructive"
        onClick={() => setConfirming(true)}
      >
        <Trash2 aria-hidden />
      </Button>
      <RemovalDialog removal={removal} open={confirming} onOpenChange={setConfirming} />
    </span>
  )
}

export { ActionsMenu, RowActions }
