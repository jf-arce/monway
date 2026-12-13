import { Link, useParams } from "react-router"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Title } from "@/components/title"
import { householdEditPath } from "@/config/paths"
import { SpaceAvatar } from "@/features/households/components/space-avatar"
import { HOUSEHOLD_SCREEN, ROLE_LABELS, SPACE_TEXT } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { canEditHousehold } from "@/features/households/utils/permissions"

function HouseholdPage() {
  const { householdId = "" } = useParams()
  const { household, isPending, isError, refetch } = useActiveHousehold(householdId)

  if (isPending) return <Skeleton className="h-16 w-full max-w-md" />

  if (isError || !household) {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert">{SPACE_TEXT.loadFailed}</p>
        <Button variant="outline" onClick={() => void refetch()}>
          {SPACE_TEXT.retry}
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <Title>{HOUSEHOLD_SCREEN.title}</Title>
      <div className="flex max-w-md items-center gap-3 rounded-lg border p-3">
        <SpaceAvatar name={household.name} color={household.color} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium">{household.name}</span>
          <span className="text-sm text-muted-foreground">
            {HOUSEHOLD_SCREEN.yourRole}: {ROLE_LABELS[household.role]}
          </span>
        </div>
        {canEditHousehold(household.role) && (
          <Link to={householdEditPath(household.id)} className={buttonVariants({ variant: "outline" })}>
            {HOUSEHOLD_SCREEN.edit}
          </Link>
        )}
      </div>
    </div>
  )
}

export { HouseholdPage }
