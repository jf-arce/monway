import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { DELETE_HOUSEHOLD } from "@/features/households/constants"
import { actionError } from "@/features/households/utils/action-error"

type DeletePanelProps = {
  householdName: string
  onDelete: () => Promise<void>
}

function DeletePanel({ householdName, onDelete }: DeletePanelProps) {
  const [typed, setTyped] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function submit() {
    setBusy(true)
    setError(undefined)
    try {
      await onDelete()
    } catch (caught) {
      setError(actionError(caught, DELETE_HOUSEHOLD.failed))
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
      <FieldError errors={error ? [{ message: error }] : []} />
    </form>
  )
}

export { DeletePanel }
