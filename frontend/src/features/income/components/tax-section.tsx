import { Check } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { TaxProfile } from "@/features/income/api/tax-profile"
import { TAX } from "@/features/income/constants"
import { formatAmount } from "@/lib/money"
import { cn } from "@/lib/utils"

type TaxStatus = TaxProfile["status"]

type TaxSectionProps = {
  profile: TaxProfile | undefined
  isPending: boolean
  isError: boolean
  onRetry: () => void
  // Lo marcado es lo guardado: elegir otra condición no lo cambia hasta que la página la guarda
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
      <div role="group" aria-labelledby="tax-title" className="flex flex-col gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {OPTIONS.map((option) => {
            const selected = profile.status === option.value
            return (
              // Botones y no radios: con flechas un radio se elige al recibir el foco, y acá elegir guarda o abre un diálogo
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                disabled={disabled}
                onClick={() => onChoose(option.value)}
                className={cn(
                  "flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 text-left font-medium outline-none transition-colors hover:border-primary/40 hover:bg-primary/10 focus-visible:border-ring disabled:cursor-wait",
                  selected && "border-primary bg-primary/10 hover:border-primary"
                )}
              >
                <span className="min-w-0">{option.label}</span>
                {/* Siempre ocupa su lugar: si aparece al elegir, el texto se corre y la card parpadea */}
                <Check aria-hidden className={cn("size-4 shrink-0 text-primary", !selected && "invisible")} />
              </button>
            )
          })}
        </div>
        {profile.status === "monotributo" && (
          <div className="flex items-center justify-between gap-3 rounded-xl border p-4">
            <p className="text-sm text-muted-foreground">{summary.join(" · ")}</p>
            <Link
              to={monotributoPath}
              aria-label={TAX.editAria}
              className="inline-flex min-h-11 min-w-11 items-center justify-center text-sm font-medium underline-offset-4 hover:underline"
            >
              {TAX.edit}
            </Link>
          </div>
        )}
      </div>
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
