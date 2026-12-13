import type { ReactNode } from "react"
import { AnimatePresence } from "motion/react"
import * as m from "motion/react-m"
import { CARD_ROWS, CardRow, CardSection } from "@/components/card-section"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { motionTransition } from "@/config/motion"
import type { Member } from "@/features/households/api/households"
import { RoleBadge } from "@/features/households/components/role-badge"
import { PENDING_MEMBERS } from "@/features/households/constants"
import { cn } from "cn"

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
    <CardSection
      id="pending-members-title"
      title={PENDING_MEMBERS.title}
      count={pending.length}
      cardClassName="bg-warning/5 ring-warning/50"
    >
      {!canDecide && <p className="mb-4 text-muted-foreground">{PENDING_MEMBERS.ownerOnly}</p>}
      <ul className={cn(CARD_ROWS, "divide-warning/30")}>
        <AnimatePresence mode="popLayout" initial={false}>
          {pending.map((member, index) => (
            <m.li
              key={member.id}
              layout
              layoutDependency={index}
              transition={motionTransition.layout}
              exit={{ opacity: 0, scale: 0.98, transition: motionTransition.fade }}
            >
              <CardRow>
                <Item>
                  <ItemMedia>{renderAvatar(member)}</ItemMedia>
                  <ItemContent className="min-w-0 gap-0.5">
                    <ItemTitle className="max-w-full">
                      <span className="truncate">{member.name || member.email}</span>
                    </ItemTitle>
                    {member.name && <ItemDescription className="truncate">{member.email}</ItemDescription>}
                    <p className="leading-5">
                      {member.email_verified ? PENDING_MEMBERS.verified : PENDING_MEMBERS.unverified}
                      {!member.email_verified && <span className="text-muted-foreground">. {PENDING_MEMBERS.warning}</span>}
                    </p>
                  </ItemContent>
                  <RoleBadge role={member.role} />
                  {canDecide && (
                    <ItemActions className="grid basis-full grid-cols-2 sm:ml-1.5 sm:flex sm:basis-auto">
                      <Button variant="outline" disabled={busy} onClick={() => onReject(member)}>
                        {PENDING_MEMBERS.reject}
                      </Button>
                      <Button disabled={busy} onClick={() => onApprove(member)}>
                        {PENDING_MEMBERS.approve}
                      </Button>
                    </ItemActions>
                  )}
                </Item>
              </CardRow>
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
    </CardSection>
  )
}

export { PendingMembers }
