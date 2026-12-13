import { ArrowLeftRight, Ellipsis, LogOut, Pencil, Trash2 } from "lucide-react"
import { useState } from "react"
import { Link } from "react-router"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  DELETE_HOUSEHOLD,
  EDIT_HOUSEHOLD,
  HOUSEHOLD_SCREEN,
  LEAVE_HOUSEHOLD,
  TRANSFER_HOUSEHOLD,
} from "@/features/households/constants"
import { actionError } from "@/features/households/utils/action-error"

type HouseholdActionsProps = {
  householdName: string
  canEdit: boolean
  // El Dueño transfiere o elimina; el resto sale
  canManage: boolean
  editPath: string
  transferPath: string
  deletePath: string
  // Se necesita la propia membresía para salir; hasta que cargue la lista no se puede
  onLeave: (() => Promise<void>) | undefined
}

const ITEM = "min-h-(--input-button-height)"

// En un menú y no a la vista: son acciones de una vez cada tanto
function HouseholdActions({ householdName, canEdit, canManage, editPath, transferPath, deletePath, onLeave }: HouseholdActionsProps) {
  const [confirming, setConfirming] = useState(false)

  return (
    <>
      {/* El margen alinea el ícono, y no el borde invisible del botón, con el de las cards */}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="-mr-2.5" />} aria-label={HOUSEHOLD_SCREEN.actions}>
          <Ellipsis className="size-5" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {canEdit && (
            <DropdownMenuItem render={<Link to={editPath} />} className={ITEM}>
              <Pencil />
              {EDIT_HOUSEHOLD.title}
            </DropdownMenuItem>
          )}
          {canManage && (
            <DropdownMenuItem render={<Link to={transferPath} />} className={ITEM}>
              <ArrowLeftRight />
              {TRANSFER_HOUSEHOLD.action}
            </DropdownMenuItem>
          )}
          {canEdit && <DropdownMenuSeparator />}
          {canManage ? (
            <DropdownMenuItem variant="destructive" render={<Link to={deletePath} />} className={ITEM}>
              <Trash2 />
              {DELETE_HOUSEHOLD.action}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem variant="destructive" disabled={!onLeave} onClick={() => setConfirming(true)} className={ITEM}>
              <LogOut />
              {LEAVE_HOUSEHOLD.action}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {onLeave && (
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title={LEAVE_HOUSEHOLD.action}
          description={LEAVE_HOUSEHOLD.confirm(householdName)}
          confirmLabel={LEAVE_HOUSEHOLD.confirmButton}
          cancelLabel={LEAVE_HOUSEHOLD.cancel}
          onConfirm={onLeave}
          errorMessage={(error) => actionError(error, LEAVE_HOUSEHOLD.failed)}
        />
      )}
    </>
  )
}

export { HouseholdActions }
