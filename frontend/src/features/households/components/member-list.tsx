import type { ReactNode } from "react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { Member } from "@/features/households/api/households"
import { MEMBERS, ROLE_LABELS } from "@/features/households/constants"
import { Title } from "@/components/title"

type MemberListProps = {
  members: Member[] | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  // El avatar de una persona es de la feature de usuarios: lo pone quien arma la pantalla
  renderAvatar: (member: Member) => ReactNode
  memberPath: (member: Member) => string
}

function MemberList({ members, isPending, isError, onRetry, renderAvatar, memberPath }: MemberListProps) {
  return (
    <section aria-labelledby="members-title" className="flex max-w-md flex-col gap-3">
      <Title as="h2" id="members-title" className="text-lg md:text-xl">
        {MEMBERS.title}
      </Title>
      {isPending && <Skeleton className="h-32 w-full" />}
      {isError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert">{MEMBERS.loadFailed}</p>
          <Button variant="outline" onClick={onRetry}>
            {MEMBERS.retry}
          </Button>
        </div>
      )}
      {members && (
        <ul className="flex flex-col divide-y rounded-lg border">
          {members.map((member) => (
            <li key={member.id}>
              <Link to={memberPath(member)} className="flex min-h-(--input-button-height) items-center gap-3 p-3">
                {renderAvatar(member)}
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">
                    {member.name || member.email}
                    {member.is_me && <span className="font-normal text-muted-foreground"> · {MEMBERS.you}</span>}
                  </span>
                  {member.name && <span className="truncate text-sm text-muted-foreground">{member.email}</span>}
                  <span className="text-sm text-muted-foreground">
                    {ROLE_LABELS[member.role]}
                    {member.status === "pending" && ` · ${MEMBERS.pending}`}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export { MemberList }
