import { Link, Navigate, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Title } from "@/components/title"
import { householdSpace, spacePath } from "@/config/paths"
import { HouseholdForm } from "@/features/households/components/household-form"
import { CREATE_HOUSEHOLD, EDIT_HOUSEHOLD } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useUpdateHousehold } from "@/features/households/hooks/use-update-household"
import type { HouseholdValues } from "@/features/households/schemas/household-schema"
import { canEditHousehold } from "@/features/households/utils/permissions"

function EditHouseholdPage() {
  const { householdId = "" } = useParams()
  const space = householdSpace(householdId)
  const navigate = useNavigate()
  const { household, isPending } = useActiveHousehold(householdId)
  const updateHousehold = useUpdateHousehold(space)
  const back = spacePath(space, "members")

  if (isPending) return <Skeleton className="h-40 w-full max-w-md" />
  if (!household || !canEditHousehold(household.role)) return <Navigate to={back} replace />

  async function submit(values: HouseholdValues) {
    await updateHousehold.mutateAsync(values)
    toast.success(EDIT_HOUSEHOLD.saved)
    await navigate(back)
  }

  return (
    <div className="flex flex-col gap-6">
      <Title>{EDIT_HOUSEHOLD.title}</Title>
      <HouseholdForm
        initialValues={{ name: household.name, color: household.color }}
        submitLabel={EDIT_HOUSEHOLD.submit}
        failedMessage={EDIT_HOUSEHOLD.failed}
        onSubmit={submit}
        cancel={
          <Link to={back} className={buttonVariants({ variant: "outline", size: "lg" })}>
            {CREATE_HOUSEHOLD.cancel}
          </Link>
        }
      />
    </div>
  )
}

export { EditHouseholdPage }
