import { useQuery } from "@tanstack/react-query"
import { Navigate, useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { Overlay } from "@/components/overlay"
import { householdSpace, spacePath } from "@/config/paths"
import { membersQuery } from "@/features/households/api/households"
import { MemberPanel } from "@/features/households/components/member-panel"
import { MEMBER_PANEL, MEMBERS } from "@/features/households/constants"
import { useActiveHousehold } from "@/features/households/hooks/use-active-household"
import { useMemberActions } from "@/features/households/hooks/use-member-actions"
import { UserAvatar } from "@/features/users/components/user-avatar"
import { nameParts } from "@/features/users/utils/name-parts"

function MemberOverlay() {
  const { householdId = "", memberId } = useParams()
  const space = householdSpace(householdId)
  const back = spacePath(space, "members")
  const navigate = useNavigate()
  const { household } = useActiveHousehold(householdId)
  const members = useQuery(membersQuery(space))
  const { changeRole, remove } = useMemberActions(space)
  const member = members.data?.find((candidate) => candidate.id === memberId)

  if (members.data && !member) return <Navigate to={back} replace />
  if (!member) return null

  const { firstName, lastName } = nameParts(member.name)
  const close = () => void navigate(back)

  return (
    <Overlay open onOpenChange={(open) => !open && close()} title={MEMBERS.detail}>
      <MemberPanel
        member={member}
        avatar={<UserAvatar firstName={firstName} lastName={lastName} email={member.email} avatarUrl={member.avatar_url} />}
        canManage={household?.role === "owner" && member.role !== "owner" && member.status === "active"}
        onChangeRole={async (role) => {
          await changeRole.mutateAsync({ memberId: member.id, role })
          toast.success(MEMBER_PANEL.saved)
          close()
        }}
        onRemove={async () => {
          await remove.mutateAsync(member.id)
          toast.success(MEMBER_PANEL.removed)
          close()
        }}
      />
    </Overlay>
  )
}

export { MemberOverlay }
