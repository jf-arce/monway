import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { DELETE_HOUSEHOLD } from "@/features/households/constants"

type DeletePanelProps = {
  householdName: string
  onDelete: () => Promise<void>
}

function DeletePanel({ householdName, onDelete }: DeletePanelProps) {
  const [typed, setTyped] = useState("")
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function submit() {
    setBusy(true)
    setFailed(false)
    try {
      await onDelete()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (typed === householdName) void submit()
      }}
    >
      <p>{DELETE_HOUSEHOLD.warning}</p>
      <Field>
        <FieldLabel htmlFor="delete-confirmation">{DELETE_HOUSEHOLD.confirmLabel(householdName)}</FieldLabel>
        <Input id="delete-confirmation" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} />
      </Field>
      <Button type="submit" variant="destructive" size="lg" disabled={typed !== householdName || busy}>
        {DELETE_HOUSEHOLD.submit}
      </Button>
      <FieldError errors={failed ? [{ message: DELETE_HOUSEHOLD.failed }] : []} />
    </form>
  )
}

export { DeletePanel }
