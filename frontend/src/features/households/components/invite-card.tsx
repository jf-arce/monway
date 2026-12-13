import { Link } from "react-router"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Title } from "@/components/title"
import type { InvitePreview } from "@/features/households/api/households"
import { SpaceAvatar } from "@/features/households/components/space-avatar"
import { INVITE_SCREEN, ROLE_LABELS } from "@/features/households/constants"

type InviteCardProps = {
  invite: InvitePreview | undefined
  // Un 404 o un 410 son respuestas esperadas; cualquier otro error es un fallo de conexión
  errorStatus: number | undefined
  isPending: boolean
  isError: boolean
  signedIn: boolean
  accepting: boolean
  acceptFailed: boolean
  loginPath: string
  registerPath: string
  homePath: string
  householdPath: (householdId: string) => string
  formatExpiry: (isoDate: string) => string
  onAccept: () => void
  onRetry: () => void
}

function InviteSurface({ children }: { children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-5 text-base">{children}</CardContent>
    </Card>
  )
}

function Message({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <InviteSurface>
      <Title as="h2" className="text-[22px] md:text-2xl">
        {title}
      </Title>
      {children && <p className="text-muted-foreground">{children}</p>}
      {action}
    </InviteSurface>
  )
}

function InviteCard(props: InviteCardProps) {
  const { invite, errorStatus, isPending, isError, signedIn, accepting, acceptFailed } = props

  if (isPending) return <Skeleton className="h-64 w-full rounded-xl" />

  const goHome = (
    <Link to={props.homePath} className={buttonVariants({ size: "lg" })}>
      {INVITE_SCREEN.goHome}
    </Link>
  )

  if (isError) {
    if (errorStatus === 404) {
      return (
        <Message title={INVITE_SCREEN.notFoundTitle} action={goHome}>
          {INVITE_SCREEN.notFound}
        </Message>
      )
    }
    if (errorStatus === 410) {
      return (
        <Message title={INVITE_SCREEN.goneTitle} action={goHome}>
          {INVITE_SCREEN.gone}
        </Message>
      )
    }
    return (
      <Message
        title={INVITE_SCREEN.loadFailed}
        action={
          <Button variant="outline" onClick={props.onRetry}>
            {INVITE_SCREEN.retry}
          </Button>
        }
      >
        {null}
      </Message>
    )
  }
  if (!invite) return null

  if (invite.status === "pending") {
    return (
      <Message title={INVITE_SCREEN.pendingTitle} action={goHome}>
        {INVITE_SCREEN.pending(invite.household_name)}
      </Message>
    )
  }

  if (invite.status === "member") {
    return (
      <Message
        title={INVITE_SCREEN.memberTitle(invite.household_name)}
        action={
          <Link
            to={invite.household_id ? props.householdPath(invite.household_id) : props.homePath}
            className={buttonVariants({ size: "lg" })}
          >
            {invite.household_id ? INVITE_SCREEN.goToHousehold : INVITE_SCREEN.goHome}
          </Link>
        }
      >
        {null}
      </Message>
    )
  }

  const role = ROLE_LABELS[invite.role]
  return (
    <InviteSurface>
      <div className="flex flex-col items-center gap-3 text-center">
        <SpaceAvatar name={invite.household_name} color={invite.household_color} size="xl" />
        <Title as="h2" className="max-w-full text-[22px] wrap-anywhere md:text-2xl">
          {INVITE_SCREEN.heading(invite.household_name)}
        </Title>
      </div>
      <p className="text-center">{invite.invited_by ? INVITE_SCREEN.invitedBy(invite.invited_by, role) : INVITE_SCREEN.invitedAs(role)}</p>
      <p className="text-center text-sm text-muted-foreground tabular-nums">{INVITE_SCREEN.expires(props.formatExpiry(invite.expires_at))}</p>
      {signedIn ? (
        <>
          <Button size="lg" disabled={accepting} onClick={props.onAccept}>
            {INVITE_SCREEN.accept}
          </Button>
          {acceptFailed && <p role="alert" className="text-sm text-destructive">{INVITE_SCREEN.acceptFailed}</p>}
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">{INVITE_SCREEN.signInHint}</p>
          <Link to={props.loginPath} className={buttonVariants({ size: "lg" })}>
            {INVITE_SCREEN.signIn}
          </Link>
          <Link to={props.registerPath} className={buttonVariants({ variant: "outline", size: "lg" })}>
            {INVITE_SCREEN.signUp}
          </Link>
        </div>
      )}
    </InviteSurface>
  )
}

export { InviteCard }
