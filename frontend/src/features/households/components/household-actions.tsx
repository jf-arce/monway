import { useState } from "react"
import { Link } from "react-router"
import { Button, buttonVariants } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import { DELETE_HOUSEHOLD, LEAVE_HOUSEHOLD, TRANSFER_HOUSEHOLD, type Role } from "@/features/households/constants"
import { actionError } from "@/features/households/utils/action-error"

type HouseholdActionsProps = {
  householdName: string
  role: Role
  hasAdmins: boolean
  transferPath: string
  deletePath: string
  // Se necesita la propia membresía para salir; hasta que cargue la lista no se puede
  onLeave: (() => Promise<void>) | undefined
}

function HouseholdActions({ householdName, role, hasAdmins, transferPath, deletePath, onLeave }: HouseholdActionsProps) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  async function leave() {
    if (!onLeave) return
    setBusy(true)
    setError(undefined)
    try {
      await onLeave()
    } catch (caught) {
      setError(actionError(caught, LEAVE_HOUSEHOLD.failed))
      setBusy(false)
    }
  }

  if (role === "owner") {
    return (
      <div className="flex max-w-md flex-col items-start gap-3">
        <p className="text-sm text-muted-foreground">
          {hasAdmins ? LEAVE_HOUSEHOLD.ownerWithAdmins : LEAVE_HOUSEHOLD.ownerWithoutAdmins}
        </p>
        {hasAdmins && (
          <Link to={transferPath} className={buttonVariants({ variant: "outline", size: "lg" })}>
            {TRANSFER_HOUSEHOLD.action}
          </Link>
        )}
        <Link to={deletePath} className={buttonVariants({ variant: "destructive", size: "lg" })}>
          {DELETE_HOUSEHOLD.action}
        </Link>
      </div>
    )
  }

  return (
    <div className="flex max-w-md flex-col gap-3">
      {confirming ? (
        <div className="flex flex-col gap-3 rounded-lg border border-destructive p-3" role="group" aria-label={LEAVE_HOUSEHOLD.action}>
          <p>{LEAVE_HOUSEHOLD.confirm(householdName)}</p>
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <Button variant="destructive" size="lg" disabled={busy || !onLeave} onClick={() => void leave()}>
              {LEAVE_HOUSEHOLD.confirmButton}
            </Button>
            <Button variant="outline" size="lg" disabled={busy} onClick={() => setConfirming(false)}>
              {LEAVE_HOUSEHOLD.cancel}
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="outline" size="lg" className="self-start" onClick={() => setConfirming(true)}>
          {LEAVE_HOUSEHOLD.action}
        </Button>
      )}
      <FieldError errors={error ? [{ message: error }] : []} />
    </div>
  )
}

export { HouseholdActions }
