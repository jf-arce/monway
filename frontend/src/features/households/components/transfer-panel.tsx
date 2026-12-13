import { useState, type ReactNode } from "react"
import { OverlayFooter } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import type { Member } from "@/features/households/api/households"
import { RoleOptions } from "@/features/households/components/role-options"
import { TRANSFER_HOUSEHOLD } from "@/features/households/constants"
import { actionError } from "@/features/households/utils/action-error"

type TransferPanelProps = {
  admins: Member[]
  // El avatar de una persona es de la feature de usuarios: lo pone quien arma la pantalla
  renderAvatar: (member: Member) => ReactNode
  onTransfer: (memberId: string) => Promise<void>
}

function TransferPanel({ admins, renderAvatar, onTransfer }: TransferPanelProps) {
  const [selected, setSelected] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  if (admins.length === 0) return <p>{TRANSFER_HOUSEHOLD.noAdmins}</p>

  async function submit() {
    if (!selected) return
    setBusy(true)
    setError(undefined)
    try {
      await onTransfer(selected)
    } catch (caught) {
      setError(actionError(caught, TRANSFER_HOUSEHOLD.failed))
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">{TRANSFER_HOUSEHOLD.description}</p>
      <RoleOptions
        label={TRANSFER_HOUSEHOLD.choose}
        value={selected}
        onChange={setSelected}
        options={admins.map((admin) => ({
          value: admin.id,
          title: admin.name || admin.email,
          description: admin.name ? admin.email : undefined,
          media: renderAvatar(admin),
        }))}
      />
      <FieldError errors={error ? [{ message: error }] : []} />
      <OverlayFooter>
        <Button size="lg" disabled={!selected || busy} onClick={() => void submit()}>
          {TRANSFER_HOUSEHOLD.submit}
        </Button>
      </OverlayFooter>
    </div>
  )
}

export { TransferPanel }
