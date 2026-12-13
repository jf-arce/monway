import { AnimatePresence } from "motion/react"
import * as m from "motion/react-m"
import { CARD_ROWS, CardRow, CardSection } from "@/components/card-section"
import { Button } from "@/components/ui/button"
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item"
import { motionTransition } from "@/config/motion"
import type { Invite } from "@/features/households/api/households"
import { RoleBadge } from "@/features/households/components/role-badge"
import { INVITE } from "@/features/households/constants"

type OpenInvitesProps = {
  invites: Invite[] | undefined
  isError: boolean
  onRetry: () => void
  onRevoke: (invite: Invite) => void
  formatExpiry: (isoDate: string) => string
}

function OpenInvites({ invites, isError, onRetry, onRevoke, formatExpiry }: OpenInvitesProps) {
  if (!isError && !invites?.length) return null

  return (
    <CardSection id="open-invites-title" title={INVITE.openTitle} count={invites?.length}>
      {isError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert">{INVITE.loadFailed}</p>
          <Button variant="outline" onClick={onRetry}>
            {INVITE.retry}
          </Button>
        </div>
      )}
      {invites && invites.length > 0 && (
        <ul className={CARD_ROWS}>
          <AnimatePresence mode="popLayout" initial={false}>
            {invites.map((invite, index) => (
              <m.li
                key={invite.id}
                layout
                layoutDependency={index}
                transition={motionTransition.layout}
                exit={{ opacity: 0, scale: 0.98, transition: motionTransition.fade }}
              >
                <CardRow>
                  <Item>
                    <ItemContent className="min-w-0 gap-1">
                      <ItemTitle>
                        <RoleBadge role={invite.role} />
                      </ItemTitle>
                      <ItemDescription className="truncate tabular-nums">
                        {invite.created_by && `${INVITE.by(invite.created_by)} · `}
                        {INVITE.expires(formatExpiry(invite.expires_at))}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <Button variant="outline" onClick={() => onRevoke(invite)}>
                        {INVITE.revoke}
                      </Button>
                    </ItemActions>
                  </Item>
                </CardRow>
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </CardSection>
  )
}

export { OpenInvites }
