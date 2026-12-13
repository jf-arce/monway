import { useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { ChangeableRole, Member } from "@/features/households/api/households"
import { CHANGEABLE_ROLES, MEMBER_PANEL, ROLE_LABELS } from "@/features/households/constants"
import { ApiError } from "@/lib/api-client"

type MemberPanelProps = {
  member: Member
  avatar: ReactNode
  // Solo el Dueño cambia roles y quita, y no sobre sí mismo
  canManage: boolean
  onChangeRole: (role: ChangeableRole) => Promise<void>
  onRemove: () => Promise<void>
}

const isChangeable = (role: Member["role"]): role is ChangeableRole => role !== "owner"

const errorMessage = (error: unknown) =>
  error instanceof ApiError && (error.status === 403 || error.status === 409) ? MEMBER_PANEL.notAllowed : MEMBER_PANEL.failed

function MemberPanel({ member, avatar, canManage, onChangeRole, onRemove }: MemberPanelProps) {
  const [role, setRole] = useState<ChangeableRole | undefined>(isChangeable(member.role) ? member.role : undefined)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const displayName = member.name || member.email

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(undefined)
    try {
      await action()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {avatar}
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium">{displayName}</span>
          {member.name && <span className="truncate text-sm text-muted-foreground">{member.email}</span>}
        </div>
      </div>
      {!canManage && (
        <p>
          <span className="text-muted-foreground">{MEMBER_PANEL.role}: </span>
          {ROLE_LABELS[member.role]}
        </p>
      )}
      {canManage && role && (
        <>
          <RadioGroup
            aria-label={MEMBER_PANEL.role}
            value={role}
            onValueChange={(next) => {
              const option = CHANGEABLE_ROLES.find((candidate) => candidate.value === next)
              if (option) setRole(option.value)
            }}
          >
            {CHANGEABLE_ROLES.map((option) => (
              <label
                key={option.value}
                className="flex min-h-(--input-button-height) cursor-pointer items-start gap-3 rounded-lg border p-3"
              >
                <RadioGroupItem value={option.value} className="mt-0.5" />
                <span className="flex flex-col">
                  <span className="font-medium">{ROLE_LABELS[option.value]}</span>
                  <span className="text-sm text-muted-foreground">{option.description}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
          <Button
            size="lg"
            disabled={busy || role === member.role}
            onClick={() => void run(() => onChangeRole(role))}
          >
            {MEMBER_PANEL.save}
          </Button>
          {confirming ? (
            <div className="flex flex-col gap-3 rounded-lg border border-destructive p-3" role="group" aria-label={MEMBER_PANEL.remove}>
              <p>{MEMBER_PANEL.confirmRemove(displayName)}</p>
              <div className="flex flex-col gap-2 sm:flex-row-reverse">
                <Button variant="destructive" size="lg" disabled={busy} onClick={() => void run(onRemove)}>
                  {MEMBER_PANEL.confirm}
                </Button>
                <Button variant="outline" size="lg" disabled={busy} onClick={() => setConfirming(false)}>
                  {MEMBER_PANEL.cancel}
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="outline" size="lg" onClick={() => setConfirming(true)}>
              {MEMBER_PANEL.remove}
            </Button>
          )}
        </>
      )}
      <FieldError errors={error ? [{ message: error }] : []} />
    </div>
  )
}

export { MemberPanel }
