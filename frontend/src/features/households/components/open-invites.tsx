import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Title } from "@/components/title"
import type { Invite } from "@/features/households/api/households"
import { INVITE, ROLE_LABELS } from "@/features/households/constants"

type OpenInvitesProps = {
  invites: Invite[] | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  onRevoke: (invite: Invite) => void
  formatExpiry: (isoDate: string) => string
}

function OpenInvites({ invites, isPending, isError, onRetry, onRevoke, formatExpiry }: OpenInvitesProps) {
  return (
    <section aria-labelledby="open-invites-title" className="flex max-w-md flex-col gap-3">
      <Title as="h2" id="open-invites-title" className="text-lg md:text-xl">
        {INVITE.openTitle}
      </Title>
      {isPending && <Skeleton className="h-16 w-full" />}
      {isError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert">{INVITE.loadFailed}</p>
          <Button variant="outline" onClick={onRetry}>
            {INVITE.retry}
          </Button>
        </div>
      )}
      {invites?.length === 0 && <p className="text-muted-foreground">{INVITE.empty}</p>}
      {invites && invites.length > 0 && (
        <ul className="flex flex-col divide-y rounded-lg border">
          {invites.map((invite) => (
            <li key={invite.id} className="flex items-center gap-3 p-3">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">{ROLE_LABELS[invite.role]}</span>
                <span className="text-sm text-muted-foreground">
                  {invite.created_by ? `${INVITE.by(invite.created_by)} · ` : ""}
                  {INVITE.expires(formatExpiry(invite.expires_at))}
                </span>
              </div>
              <Button variant="outline" onClick={() => onRevoke(invite)}>
                {INVITE.revoke}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export { OpenInvites }
