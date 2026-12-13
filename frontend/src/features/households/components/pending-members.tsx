import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Title } from "@/components/title"
import type { Member } from "@/features/households/api/households"
import { PENDING_MEMBERS, ROLE_LABELS } from "@/features/households/constants"

type PendingMembersProps = {
  pending: Member[]
  // Solo el Dueño decide: el Administrador ve la lista sin botones
  canDecide: boolean
  busy: boolean
  renderAvatar: (member: Member) => ReactNode
  onApprove: (member: Member) => void
  onReject: (member: Member) => void
}

function PendingMembers({ pending, canDecide, busy, renderAvatar, onApprove, onReject }: PendingMembersProps) {
  if (pending.length === 0) return null

  return (
    <section aria-labelledby="pending-members-title" className="flex max-w-md flex-col gap-3">
      <Title as="h2" id="pending-members-title" className="text-lg md:text-xl">
        {PENDING_MEMBERS.title}
      </Title>
      {!canDecide && <p className="text-sm text-muted-foreground">{PENDING_MEMBERS.ownerOnly}</p>}
      <ul className="flex flex-col divide-y rounded-lg border">
        {pending.map((member) => (
          <li key={member.id} className="flex flex-col gap-3 p-3">
            <div className="flex items-center gap-3">
              {renderAvatar(member)}
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-medium">{member.name || member.email}</span>
                {member.name && <span className="truncate text-sm text-muted-foreground">{member.email}</span>}
                <span className="text-sm text-muted-foreground">{ROLE_LABELS[member.role]}</span>
              </div>
            </div>
            <p className="text-sm">
              <span className="font-medium">{member.email_verified ? PENDING_MEMBERS.verified : PENDING_MEMBERS.unverified}</span>
              {!member.email_verified && <span className="text-muted-foreground">. {PENDING_MEMBERS.warning}</span>}
            </p>
            {canDecide && (
              <div className="flex flex-col gap-2 sm:flex-row-reverse">
                <Button size="lg" disabled={busy} onClick={() => onApprove(member)}>
                  {PENDING_MEMBERS.approve}
                </Button>
                <Button size="lg" variant="outline" disabled={busy} onClick={() => onReject(member)}>
                  {PENDING_MEMBERS.reject}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export { PendingMembers }
