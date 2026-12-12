import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { buttonVariants } from "@/components/ui/button"
import { Title } from "@/components/title"
import { PERSONAL_HOME, householdSpace, spacePath } from "@/config/paths"
import { HouseholdForm } from "@/features/households/components/household-form"
import { CREATE_HOUSEHOLD } from "@/features/households/constants"
import { useCreateHousehold } from "@/features/households/hooks/use-create-household"
import type { HouseholdValues } from "@/features/households/schemas/household-schema"

function NewHouseholdPage() {
  const navigate = useNavigate()
  const createHousehold = useCreateHousehold()

  async function submit(values: HouseholdValues) {
    const household = await createHousehold.mutateAsync(values)
    toast.success(CREATE_HOUSEHOLD.created)
    await navigate(spacePath(householdSpace(household.id), "home"))
  }

  return (
    <div className="flex flex-col gap-6">
      <Title>{CREATE_HOUSEHOLD.title}</Title>
      <HouseholdForm
        onSubmit={submit}
        cancel={
          <Link to={PERSONAL_HOME} className={buttonVariants({ variant: "outline", size: "lg" })}>
            {CREATE_HOUSEHOLD.cancel}
          </Link>
        }
      />
    </div>
  )
}

export { NewHouseholdPage }
