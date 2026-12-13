import { useQuery } from "@tanstack/react-query"
import { useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { Overlay } from "@/components/overlay"
import { householdSpace, spacePath } from "@/config/paths"
import { membersQuery } from "@/features/households/api/households"
import { TransferPanel } from "@/features/households/components/transfer-panel"
import { TRANSFER_HOUSEHOLD } from "@/features/households/constants"
import { useHouseholdActions } from "@/features/households/hooks/use-household-actions"

function TransferOverlay() {
  const { householdId = "" } = useParams()
  const space = householdSpace(householdId)
  const back = spacePath(space, "members")
  const navigate = useNavigate()
  const members = useQuery(membersQuery(space))
  const { transfer } = useHouseholdActions(space)
  const admins = members.data?.filter((member) => member.role === "admin" && member.status === "active")

  return (
    <Overlay open onOpenChange={(open) => !open && void navigate(back)} title={TRANSFER_HOUSEHOLD.title}>
      {admins && (
        <TransferPanel
          admins={admins}
          onTransfer={async (memberId) => {
            await transfer.mutateAsync(memberId)
            toast.success(TRANSFER_HOUSEHOLD.done)
            await navigate(back)
          }}
        />
      )}
    </Overlay>
  )
}

export { TransferOverlay }
