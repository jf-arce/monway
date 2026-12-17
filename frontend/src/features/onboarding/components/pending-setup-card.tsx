import { ChevronRight } from "lucide-react"
import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { onboardingPath, type OnboardingStep } from "@/config/paths"
import { ONBOARDING, PENDING_LABELS } from "@/features/onboarding/constants"

type PendingSetupCardProps = {
  pending: readonly OnboardingStep[]
  hiding: boolean
  onHide: () => void
}

function PendingSetupCard({ pending, hiding, onHide }: PendingSetupCardProps) {
  return (
    <section aria-labelledby="pending-setup-title" className="flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground">
      <h2 id="pending-setup-title" className="text-base font-medium">
        {ONBOARDING.pendingTitle}
      </h2>
      <ul className="flex flex-col">
        {pending.map((step) => (
          <li key={step}>
            <Link
              to={onboardingPath(step)}
              className="flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {PENDING_LABELS[step]}
              <ChevronRight aria-hidden className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
      <Button variant="ghost" className="self-start" disabled={hiding} onClick={onHide}>
        {ONBOARDING.hide}
      </Button>
    </section>
  )
}

export { PendingSetupCard }
