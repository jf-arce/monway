import { TriangleAlert } from "lucide-react"
import { useState } from "react"
import { OverlayFooter } from "@/components/overlay"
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
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        if (typed === householdName) void submit()
      }}
    >
      <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4">
        <TriangleAlert className="size-5 shrink-0 text-destructive" aria-hidden />
        <p>{DELETE_HOUSEHOLD.warning}</p>
      </div>
      <Field>
        <FieldLabel htmlFor="delete-confirmation">{DELETE_HOUSEHOLD.confirmLabel(householdName)}</FieldLabel>
        <Input id="delete-confirmation" autoComplete="off" value={typed} onChange={(event) => setTyped(event.target.value)} />
      </Field>
      <FieldError errors={error ? [{ message: error }] : []} />
      <OverlayFooter>
        <Button type="submit" variant="destructive" size="lg" disabled={typed !== householdName || busy}>
          {DELETE_HOUSEHOLD.submit}
        </Button>
      </OverlayFooter>
    </form>
  )
}

export { DeletePanel }
