import { useLocation, useNavigate } from "react-router"
import { toast } from "sonner"
import { Overlay } from "@/components/overlay"
import { householdSpace, spacePath, withoutNewHousehold } from "@/config/paths"
import { HouseholdForm } from "@/features/households/components/household-form"
import { CREATE_HOUSEHOLD } from "@/features/households/constants"
import { useCreateHousehold } from "@/features/households/hooks/use-create-household"
import { useRouteOverlay } from "@/hooks/use-route-overlay"

function NewHouseholdOverlay() {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const overlay = useRouteOverlay({ pathname, search: withoutNewHousehold(search) }, { replace: true })
  const createHousehold = useCreateHousehold()

  return (
    <Overlay {...overlay.props} title={CREATE_HOUSEHOLD.title}>
      <HouseholdForm
        onSubmit={async (values) => {
          const household = await createHousehold.mutateAsync(values)
          toast.success(CREATE_HOUSEHOLD.created)
          await navigate(spacePath(householdSpace(household.id), "home"))
        }}
        onCancel={overlay.close}
      />
    </Overlay>
  )
}

export { NewHouseholdOverlay }
