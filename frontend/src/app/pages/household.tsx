import { useQuery } from "@tanstack/react-query"
import { Link, Outlet, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Title } from "@/components/title"
import { PERSONAL_HOME, householdEditPath, householdSpace, spacePath } from "@/config/paths"
import { invitesQuery, type Member, membersQuery } from "@/features/households/api/households"
import { OpenInvites } from "@/features/households/components/open-invites"
import { useMemberActions } from "@/features/households/hooks/use-member-actions"
import { useInviteActions } from "@/features/households/hooks/use-invite-actions"
import { actionError } from "@/features/households/utils/action-error"
import { formatExpiry } from "@/features/households/utils/format-expiry"
import { HouseholdActions } from "@/features/households/components/household-actions"
import { PendingMembers } from "@/features/households/components/pending-members"
import { MemberList } from "@/features/households/components/member-list"
import { SpaceAvatar } from "@/features/households/components/space-avatar"
import { HOUSEHOLD_SCREEN, INVITE, LEAVE_HOUSEHOLD, PENDING_MEMBERS, ROLE_LABELS, SPACE_TEXT } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useHouseholdActions } from "@/features/households/hooks/use-household-actions"
import { canEditHousehold, canInvite } from "@/features/households/utils/permissions"
import { UserAvatar } from "@/features/users/components/user-avatar"
import { nameParts } from "@/features/users/utils/name-parts"

function renderAvatar(member: Member) {
  const { firstName, lastName } = nameParts(member.name)
  return <UserAvatar firstName={firstName} lastName={lastName} email={member.email} avatarUrl={member.avatar_url} />
}

function HouseholdPage() {
  const { householdId = "" } = useParams()
  const { household, isPending, isError, refetch } = useActiveHousehold(householdId)
  const space = householdSpace(householdId)
  const members = useQuery(membersQuery(space))
  const { leave, forget } = useHouseholdActions(space)
  const canSeeInvites = household ? canInvite(household.role) : false
  const invites = useQuery({ ...invitesQuery(space), enabled: canSeeInvites })
  const { revoke } = useInviteActions(space)
  const { approve, remove } = useMemberActions(space)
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
      <PendingMembers
        pending={canInvite(household.role) ? (members.data?.filter((member) => member.status === "pending") ?? []) : []}
        canDecide={household.role === "owner"}
        busy={approve.isPending || remove.isPending}
        renderAvatar={renderAvatar}
        onApprove={(member) =>
          approve.mutate(member.id, {
            onSuccess: () => toast.success(PENDING_MEMBERS.approved),
            onError: (error) => toast.error(actionError(error, PENDING_MEMBERS.failed)),
          })
        }
        onReject={(member) =>
          remove.mutate(member.id, {
            onSuccess: () => toast.success(PENDING_MEMBERS.rejected),
            onError: (error) => toast.error(actionError(error, PENDING_MEMBERS.failed)),
          })
        }
      />
      <MemberList
        members={members.data?.filter((member) => member.status === "active")}
        isPending={members.isPending}
        isError={members.isError}
        onRetry={() => void members.refetch()}
        renderAvatar={renderAvatar}
        memberPath={(member) => `${spacePath(space, "members")}/${member.id}`}
      />
      {canInvite(household.role) && (
        <div className="flex max-w-md flex-col gap-4">
          <Link to={`${spacePath(space, "members")}/invite`} className={buttonVariants({ size: "lg" })}>
            {INVITE.title}
          </Link>
          <OpenInvites
            invites={invites.data}
            isPending={invites.isPending}
            isError={invites.isError}
            onRetry={() => void invites.refetch()}
            onRevoke={(invite) =>
              revoke.mutate(invite.id, {
                onSuccess: () => toast.success(INVITE.revoked),
                onError: (error) => toast.error(actionError(error, INVITE.revokeFailed)),
              })
            }
            formatExpiry={formatExpiry}
          />
        </div>
      )}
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
