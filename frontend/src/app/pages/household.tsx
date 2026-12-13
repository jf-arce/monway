import { useQuery } from "@tanstack/react-query"
import { Link, Outlet, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Title } from "@/components/title"
import { PERSONAL_HOME, householdEditPath, householdSpace, spacePath } from "@/config/paths"
import { membersQuery } from "@/features/households/api/households"
import { HouseholdActions } from "@/features/households/components/household-actions"
import { MemberList } from "@/features/households/components/member-list"
import { SpaceAvatar } from "@/features/households/components/space-avatar"
import { HOUSEHOLD_SCREEN, LEAVE_HOUSEHOLD, ROLE_LABELS, SPACE_TEXT } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useHouseholdActions } from "@/features/households/hooks/use-household-actions"
import { canEditHousehold } from "@/features/households/utils/permissions"
import { UserAvatar } from "@/features/users/components/user-avatar"
import { nameParts } from "@/features/users/utils/name-parts"

function HouseholdPage() {
  const { householdId = "" } = useParams()
  const { household, isPending, isError, refetch } = useActiveHousehold(householdId)
  const space = householdSpace(householdId)
  const members = useQuery(membersQuery(space))
  const { leave, forget } = useHouseholdActions(space)
  const navigate = useNavigate()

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

  const myMemberId = members.data?.find((member) => member.is_me)?.id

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
      <MemberList
        members={members.data}
        isPending={members.isPending}
        isError={members.isError}
        onRetry={() => void members.refetch()}
        renderAvatar={(member) => {
          const { firstName, lastName } = nameParts(member.name)
          return <UserAvatar firstName={firstName} lastName={lastName} email={member.email} avatarUrl={member.avatar_url} />
        }}
        memberPath={(member) => `${spacePath(space, "members")}/${member.id}`}
      />
      <HouseholdActions
        householdName={household.name}
        role={household.role}
        hasAdmins={members.data?.some((member) => member.role === "admin" && member.status === "active") ?? false}
        transferPath={`${spacePath(space, "members")}/transfer`}
        deletePath={`${spacePath(space, "members")}/delete`}
        onLeave={
          myMemberId
            ? async () => {
                await leave.mutateAsync(myMemberId)
                toast.success(LEAVE_HOUSEHOLD.left)
                // Con flushSync la pantalla ya se desmontó al limpiar la caché: si no, volvería a pedir lo que se descarta
                await navigate(PERSONAL_HOME, { flushSync: true })
                await forget()
              }
            : undefined
        }
      />
      <Outlet />
    </div>
  )
}

export { HouseholdPage }
