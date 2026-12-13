import { useState } from "react"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { ChangeableRole, CreatedInvite } from "@/features/households/api/households"
import { InviteLink } from "@/features/households/components/invite-link"
import { CHANGEABLE_ROLES, INVITE, ROLE_LABELS } from "@/features/households/constants"

type InvitePanelProps = {
  roles: ChangeableRole[]
  buildUrl: (token: string) => string
  onCreate: (role: ChangeableRole) => Promise<CreatedInvite>
  onDone: () => void
}

function InvitePanel({ roles, buildUrl, onCreate, onDone }: InvitePanelProps) {
  const [role, setRole] = useState<ChangeableRole | undefined>(roles.at(-1))
  const [created, setCreated] = useState<CreatedInvite>()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function generate() {
    if (!role) return
    setBusy(true)
    setFailed(false)
    try {
      setCreated(await onCreate(role))
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  if (created) {
    return (
      <div className="flex flex-col gap-4">
        <p>{INVITE.generated}</p>
        <p className="text-sm text-muted-foreground">{INVITE.approval}</p>
        <InviteLink url={buildUrl(created.token)} expiresAt={created.expires_at} />
        <Button size="lg" variant="outline" onClick={onDone}>
          {INVITE.done}
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <RadioGroup
        aria-label={INVITE.role}
        value={role ?? ""}
        onValueChange={(next) => setRole(roles.find((candidate) => candidate === next))}
      >
        {CHANGEABLE_ROLES.filter((option) => roles.includes(option.value)).map((option) => (
          <label key={option.value} className="flex min-h-(--input-button-height) cursor-pointer items-start gap-3 rounded-lg border p-3">
            <RadioGroupItem value={option.value} className="mt-0.5" />
            <span className="flex flex-col">
              <span className="font-medium">{ROLE_LABELS[option.value]}</span>
              <span className="text-sm text-muted-foreground">{option.description}</span>
            </span>
          </label>
        ))}
      </RadioGroup>
      <Button size="lg" disabled={!role || busy} onClick={() => void generate()}>
        {INVITE.generate}
      </Button>
      <FieldError errors={failed ? [{ message: INVITE.failed }] : []} />
    </div>
  )
}

export { InvitePanel }
