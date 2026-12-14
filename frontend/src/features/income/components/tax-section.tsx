import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import type { TaxProfile } from "@/features/income/api/tax-profile"
import { TAX } from "@/features/income/constants"
import { formatAmount } from "@/lib/money"

type TaxStatus = TaxProfile["status"]

type TaxSectionProps = {
  profile: TaxProfile | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  // El estado del grupo es el guardado: elegir otra condición no lo cambia hasta que la página la guarda
  onChoose: (status: TaxStatus) => void
  // Editar el monotributo abre su diálogo
  monotributoPath: string
  disabled?: boolean
}

const OPTIONS = [
  { value: "none", label: TAX.none },
  { value: "monotributo", label: TAX.monotributo },
  { value: "registered", label: TAX.registered },
] as const satisfies readonly { value: TaxStatus; label: string }[]

function TaxSection({ profile, isPending, isError, onRetry, onChoose, monotributoPath, disabled }: TaxSectionProps) {
  const content = (() => {
    if (isPending) return <Skeleton className="h-40 rounded-xl" aria-busy />
    if (isError || !profile) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p role="alert">{TAX.loadFailed}</p>
          <Button variant="outline" onClick={onRetry}>
            {TAX.retry}
          </Button>
        </div>
      )
    }

    const summary = [
      TAX.summary(profile.category),
      profile.fee_cents === null ? undefined : TAX.fee(formatAmount(profile.fee_cents)),
      profile.fee_due_day === null ? undefined : TAX.feeDay(profile.fee_due_day),
      profile.fee_in_expenses ? TAX.inExpenses : undefined,
    ].filter((part) => part !== undefined)

    return (
      <RadioGroup
        aria-labelledby="tax-title"
        value={profile.status}
        disabled={disabled}
        onValueChange={(next) => {
          const chosen = OPTIONS.find((option) => option.value === next)
          if (chosen) onChoose(chosen.value)
        }}
      >
        {OPTIONS.map((option) => (
          <div key={option.value} className="flex flex-col gap-2 rounded-xl border p-1">
            <label className="flex min-h-11 items-center gap-3 rounded-lg px-3 has-focus-visible:bg-muted/50">
              <RadioGroupItem value={option.value} />
              <span className="font-medium">{option.label}</span>
            </label>
            {option.value === "monotributo" && profile.status === "monotributo" && (
              <div className="flex items-center justify-between gap-3 px-3 pb-2">
                <p className="text-sm text-muted-foreground">{summary.join(" · ")}</p>
                <Link to={monotributoPath} aria-label={TAX.editAria} className="text-sm font-medium underline-offset-4 hover:underline">
                  {TAX.edit}
                </Link>
              </div>
            )}
          </div>
        ))}
      </RadioGroup>
    )
  })()

  return (
    <section aria-labelledby="tax-title" className="flex flex-col gap-4">
      <h2 id="tax-title" className="flex min-h-(--input-button-height) items-center text-base font-medium">
        {TAX.title}
      </h2>
      {content}
    </section>
  )
}

export { TaxSection }
