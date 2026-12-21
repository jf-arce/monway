import { useState } from "react"
import { OverlayFooter } from "@/components/overlay"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MOVE_EXPENSE } from "@/features/expenses/constants"

type HouseholdOption = { id: string; name: string }

type MovePanelProps = {
  // Los hogares donde la persona puede cargar gastos; hay al menos uno
  households: readonly [HouseholdOption, ...HouseholdOption[]]
  methodName: string | undefined
  onMove: (household: HouseholdOption) => Promise<void>
  onCancel: () => void
}

function MovePanel({ households, methodName, onMove, onCancel }: MovePanelProps) {
  const [household, setHousehold] = useState(households[0])
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function submit() {
    setBusy(true)
    setFailed(false)
    try {
      await onMove(household)
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2 text-sm">
        <p>{MOVE_EXPENSE.description}</p>
        {methodName && <p>{MOVE_EXPENSE.methodWarning(methodName)}</p>}
      </div>
      {households.length > 1 && (
        <Field>
          <FieldLabel htmlFor="move-household">{MOVE_EXPENSE.household}</FieldLabel>
          <Select
            items={households.map(({ id, name }) => ({ value: id, label: name }))}
            value={household.id}
            onValueChange={(next) => {
              const chosen = households.find((option) => option.id === next)
              if (chosen) setHousehold(chosen)
            }}
          >
            <SelectTrigger id="move-household">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {households.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      )}
      <FieldError errors={failed ? [{ message: MOVE_EXPENSE.failed }] : []} />
      <OverlayFooter>
        <Button size="lg" disabled={busy} aria-busy={busy} onClick={() => void submit()}>
          {MOVE_EXPENSE.submit(household.name)}
        </Button>
        <Button variant="outline" size="lg" onClick={onCancel}>
          {MOVE_EXPENSE.cancel}
        </Button>
      </OverlayFooter>
    </div>
  )
}

export { MovePanel }
