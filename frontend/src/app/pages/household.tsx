import { useQuery } from "@tanstack/react-query"
import { UserPlus } from "lucide-react"
import { Link, Outlet, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { PageHeader } from "@/components/page-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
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
import {
  INVITE,
  LEAVE_HOUSEHOLD,
  MEMBER_PANEL,
  PENDING_MEMBERS,
  SPACE_TEXT,
} from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useHouseholdActions } from "@/features/households/hooks/use-household-actions"
import { canEditHousehold, canInvite, canManageHousehold, canManageMember } from "@/features/households/utils/permissions"
import { UserAvatar } from "@/features/users/components/user-avatar"
import { nameParts } from "@/features/users/utils/name-parts"

function renderAvatar(member: Member) {
  const { firstName, lastName } = nameParts(member.name)
  return <UserAvatar firstName={firstName} lastName={lastName} email={member.email} avatarUrl={member.avatar_url} />
}

// Más angosta que el resto: en filas más anchas el nombre queda lejos de su acción
const LAYOUT = "mx-auto flex w-full max-w-3xl flex-col gap-4"

function HouseholdPage() {
  const { householdId = "" } = useParams()
  const { household, isPending, isError, refetch } = useActiveHousehold(householdId)
  const space = householdSpace(householdId)
  const members = useQuery(membersQuery(space))
  const { leave, forget } = useHouseholdActions(space)
  const canSeeInvites = household ? canInvite(household.role) : false
  const invites = useQuery({ ...invitesQuery(space), enabled: canSeeInvites })
  const { revoke } = useInviteActions(space)
  const { approve, changeRole, remove } = useMemberActions(space)
  const navigate = useNavigate()

  if (isPending) {
    return (
      <div className={LAYOUT} aria-busy>
        <div className="flex items-center gap-4">
          <Skeleton className="size-16 rounded-full" />
          <Skeleton className="h-12 w-48" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    )
  }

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
  const canManage = canManageHousehold(household.role)
  const pending = canSeeInvites ? (members.data?.filter((member) => member.status === "pending") ?? []) : []
  const active = members.data?.filter((member) => member.status === "active")

  return (
    <div className={LAYOUT}>
      <PageHeader
        className="mb-4"
        media={<SpaceAvatar name={household.name} color={household.color} size="xl" />}
        title={household.name}
        action={
          <HouseholdActions
            householdName={household.name}
            canEdit={canEditHousehold(household.role)}
            canManage={canManage}
            editPath={householdEditPath(household.id)}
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
        }
      />
      <PendingMembers
        pending={pending}
        canDecide={canManage}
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
        key={householdId}
        members={active}
        isPending={members.isPending}
        isError={members.isError}
        onRetry={() => void members.refetch()}
        renderAvatar={renderAvatar}
        canManage={(member) => canManageMember(household.role, member)}
        changingMemberId={changeRole.isPending ? changeRole.variables.memberId : undefined}
        onChangeRole={(member, role) =>
          changeRole.mutate(
            { memberId: member.id, role },
            {
              onSuccess: () => toast.success(MEMBER_PANEL.saved),
              onError: (error) => toast.error(actionError(error, MEMBER_PANEL.failed)),
            },
          )
        }
        onRemove={async (member) => {
          await remove.mutateAsync(member.id)
          toast.success(MEMBER_PANEL.removed)
        }}
        action={
          canSeeInvites && (
            <Link to={`${spacePath(space, "members")}/invite`} className={buttonVariants()}>
              <UserPlus aria-hidden />
              {INVITE.title}
            </Link>
          )
        }
      />
      {canSeeInvites && (
        <OpenInvites
          invites={invites.data}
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
      )}
      <Outlet />
    </div>
  )
}

export { HouseholdPage }
