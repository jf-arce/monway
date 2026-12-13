import { useState } from "react"
import { Button } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { Member } from "@/features/households/api/households"
import { TRANSFER_HOUSEHOLD } from "@/features/households/constants"
import { actionError } from "@/features/households/utils/action-error"

type TransferPanelProps = {
  admins: Member[]
  onTransfer: (memberId: string) => Promise<void>
}

function TransferPanel({ admins, onTransfer }: TransferPanelProps) {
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
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{TRANSFER_HOUSEHOLD.description}</p>
      <RadioGroup aria-label={TRANSFER_HOUSEHOLD.choose} value={selected ?? ""} onValueChange={(next) => setSelected(String(next))}>
        {admins.map((admin) => (
          <label key={admin.id} className="flex min-h-(--input-button-height) cursor-pointer items-center gap-3 rounded-lg border p-3">
            <RadioGroupItem value={admin.id} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium">{admin.name || admin.email}</span>
              {admin.name && <span className="truncate text-sm text-muted-foreground">{admin.email}</span>}
            </span>
          </label>
        ))}
      </RadioGroup>
      <Button size="lg" disabled={!selected || busy} onClick={() => void submit()}>
        {TRANSFER_HOUSEHOLD.submit}
      </Button>
      <FieldError errors={error ? [{ message: error }] : []} />
    </div>
  )
}

export { TransferPanel }
