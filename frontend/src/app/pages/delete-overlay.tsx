import { Navigate, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { Overlay } from "@/components/overlay"
import { PERSONAL_HOME, householdSpace, spacePath } from "@/config/paths"
import { DeletePanel } from "@/features/households/components/delete-panel"
import { DELETE_HOUSEHOLD } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useHouseholdActions } from "@/features/households/hooks/use-household-actions"
import { canManageHousehold } from "@/features/households/utils/permissions"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

function DeleteOverlay() {
  const { householdId = "" } = useParams()
  const space = householdSpace(householdId)
  const navigate = useNavigate()
  const back = spacePath(space, "members")
  const overlay = useRouteOverlay(back)
  const { household, isPending } = useActiveHousehold(householdId)
  const { destroy, forget } = useHouseholdActions(space)

  if (isPending) return null
  if (!household || !canManageHousehold(household.role)) return <Navigate to={back} replace />

  return (
    <Overlay {...overlay.props} title={DELETE_HOUSEHOLD.title}>
      <DeletePanel
        householdName={household.name}
        onDelete={async () => {
          await destroy.mutateAsync()
          toast.success(DELETE_HOUSEHOLD.done)
          await navigate(PERSONAL_HOME, { flushSync: true })
          await forget()
        }}
      />
    </Overlay>
  )
}

export { DeleteOverlay }
