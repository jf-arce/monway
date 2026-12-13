import { useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { Overlay } from "@/components/overlay"
import { PERSONAL_HOME, householdSpace, spacePath } from "@/config/paths"
import { DeletePanel } from "@/features/households/components/delete-panel"
import { DELETE_HOUSEHOLD } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useHouseholdActions } from "@/features/households/hooks/use-household-actions"

function DeleteOverlay() {
  const { householdId = "" } = useParams()
  const space = householdSpace(householdId)
  const navigate = useNavigate()
  const { household } = useActiveHousehold(householdId)
  const { destroy, forget } = useHouseholdActions(space)

  return (
    <Overlay open onOpenChange={(open) => !open && void navigate(spacePath(space, "members"))} title={DELETE_HOUSEHOLD.title}>
      {household && (
        <DeletePanel
          householdName={household.name}
          onDelete={async () => {
            await destroy.mutateAsync()
            toast.success(DELETE_HOUSEHOLD.done)
            await navigate(PERSONAL_HOME, { flushSync: true })
            await forget()
          }}
        />
      )}
    </Overlay>
  )
}

export { DeleteOverlay }
