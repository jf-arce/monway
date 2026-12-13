import { Navigate, useParams } from "react-router"
import { Overlay } from "@/components/overlay"
import { householdSpace, invitePath, spacePath } from "@/config/paths"
import { InvitePanel } from "@/features/households/components/invite-panel"
import { INVITE } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useInviteActions } from "@/features/households/hooks/use-invite-actions"
import { formatExpiry } from "@/features/households/utils/format-expiry"
import { invitableRoles } from "@/features/households/utils/permissions"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

function InviteOverlay() {
  const { householdId = "" } = useParams()
  const space = householdSpace(householdId)
  const back = spacePath(space, "members")
  const overlay = useRouteOverlay(back)
  const { household, isPending } = useActiveHousehold(householdId)
  const { create } = useInviteActions(space)

  if (isPending) return null
  const roles = household ? invitableRoles(household.role) : []
  if (roles.length === 0) return <Navigate to={back} replace />

  return (
    <Overlay {...overlay.props} title={INVITE.dialogTitle}>
      <InvitePanel
        roles={roles}
        buildUrl={(token) => `${window.location.origin}${invitePath(token)}`}
        formatExpiry={formatExpiry}
        onCreate={(role) => create.mutateAsync(role)}
        onClose={overlay.close}
      />
    </Overlay>
  )
}

export { InviteOverlay }
