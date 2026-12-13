import { useQuery } from "@tanstack/react-query"
import { Navigate, useParams } from "react-router"
import { toast } from "sonner"
import { Overlay } from "@/components/overlay"
import { householdSpace, spacePath } from "@/config/paths"
import { membersQuery } from "@/features/households/api/households"
import { TransferPanel } from "@/features/households/components/transfer-panel"
import { TRANSFER_HOUSEHOLD } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useHouseholdActions } from "@/features/households/hooks/use-household-actions"
import { canManageHousehold } from "@/features/households/utils/permissions"
import { useRouteOverlay } from "@/hooks/use-route-overlay"
import { UserAvatar } from "@/features/users/components/user-avatar"
import { nameParts } from "@/features/users/utils/name-parts"

function TransferOverlay() {
  const { householdId = "" } = useParams()
  const space = householdSpace(householdId)
  const back = spacePath(space, "members")
  const overlay = useRouteOverlay(back)
  const { household, isPending } = useActiveHousehold(householdId)
  const members = useQuery(membersQuery(space))
  const { transfer } = useHouseholdActions(space)
  const admins = members.data?.filter((member) => member.role === "admin" && member.status === "active")

  // Se abre recién con la lista, para que el foco caiga en la primera opción y no en Cerrar
  if (isPending || members.isPending) return null
  // Al transferir se deja de ser Dueño: ahí el panel se cierra solo, con su animación
  const allowed = household && canManageHousehold(household.role)
  if (!allowed && transfer.isIdle) return <Navigate to={back} replace />

  return (
    <Overlay {...overlay.props} title={TRANSFER_HOUSEHOLD.title}>
      {admins && (
        <TransferPanel
          admins={admins}
          renderAvatar={(member) => {
            const { firstName, lastName } = nameParts(member.name)
            return <UserAvatar firstName={firstName} lastName={lastName} email={member.email} avatarUrl={member.avatar_url} />
          }}
          onTransfer={async (memberId) => {
            await transfer.mutateAsync(memberId)
            toast.success(TRANSFER_HOUSEHOLD.done)
            overlay.close()
          }}
        />
      )}
    </Overlay>
  )
}

export { TransferOverlay }
