import { Navigate, useNavigate, useParams } from "react-router"
import { Overlay } from "@/components/overlay"
import { householdSpace, invitePath, spacePath } from "@/config/paths"
import { InvitePanel } from "@/features/households/components/invite-panel"
import { INVITE } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useInviteActions } from "@/features/households/hooks/use-invite-actions"
import { invitableRoles } from "@/features/households/utils/permissions"

function InviteOverlay() {
  const { householdId = "" } = useParams()
  const space = householdSpace(householdId)
  const back = spacePath(space, "members")
  const navigate = useNavigate()
  const { household, isPending } = useActiveHousehold(householdId)
  const { create } = useInviteActions(space)

  if (isPending) return null
  const roles = household ? invitableRoles(household.role) : []
  if (roles.length === 0) return <Navigate to={back} replace />

  return (
    <Overlay open onOpenChange={(open) => !open && void navigate(back)} title={INVITE.title}>
      <InvitePanel
        roles={roles}
        buildUrl={(token) => `${window.location.origin}${invitePath(token)}`}
        onCreate={(role) => create.mutateAsync(role)}
        onDone={() => void navigate(back)}
      />
    </Overlay>
  )
}

export { InviteOverlay }
