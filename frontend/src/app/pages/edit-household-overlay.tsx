import { Navigate, useParams } from "react-router"
import { toast } from "sonner"
import { Overlay } from "@/components/overlay"
import { householdSpace, spacePath } from "@/config/paths"
import { HouseholdForm } from "@/features/households/components/household-form"
import { EDIT_HOUSEHOLD } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useUpdateHousehold } from "@/features/households/hooks/use-update-household"
import { canEditHousehold } from "@/features/households/utils/permissions"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

function EditHouseholdOverlay() {
  const { householdId = "" } = useParams()
  const space = householdSpace(householdId)
  const back = spacePath(space, "members")
  const overlay = useRouteOverlay(back)
  const { household, isPending } = useActiveHousehold(householdId)
  const updateHousehold = useUpdateHousehold(space)

  if (isPending) return null
  if (!household || !canEditHousehold(household.role)) return <Navigate to={back} replace />

  return (
    <Overlay {...overlay.props} title={EDIT_HOUSEHOLD.title}>
      <HouseholdForm
        initialValues={{ name: household.name, color: household.color }}
        submitLabel={EDIT_HOUSEHOLD.submit}
        failedMessage={EDIT_HOUSEHOLD.failed}
        onSubmit={async (values) => {
          await updateHousehold.mutateAsync(values)
          toast.success(EDIT_HOUSEHOLD.saved)
          overlay.close()
        }}
        onCancel={overlay.close}
      />
    </Overlay>
  )
}

export { EditHouseholdOverlay }
