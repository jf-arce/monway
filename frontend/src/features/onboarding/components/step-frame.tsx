import { ArrowLeft } from "lucide-react"
import type { ReactNode } from "react"
import { Link } from "react-router"
import { PageHeader } from "@/components/page-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { ONBOARDING_STEPS, onboardingPath, type OnboardingStep } from "@/config/paths"
import { ONBOARDING, STEP_HELP, STEP_LABELS } from "@/features/onboarding/constants"

type StepFrameProps = {
  step: OnboardingStep
  children: ReactNode
  // Seguir pide haber cargado algo; saltear no
  canContinue: boolean
  continueLabel?: string
  busy?: boolean
  onContinue: () => void
  onSkip: () => void
}

// Atrás vuelve al paso anterior o a la bienvenida, sin perder lo cargado: cada diálogo ya lo guardó
const backPath = (step: OnboardingStep) => onboardingPath(ONBOARDING_STEPS[ONBOARDING_STEPS.indexOf(step) - 1])

function StepFrame({ step, children, canContinue, continueLabel = ONBOARDING.next, busy = false, onContinue, onSkip }: StepFrameProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <PageHeader title={STEP_LABELS[step]} subtitle={STEP_HELP[step]} />
      {children}
      <div className="flex flex-col gap-3 border-t pt-6">
        {!canContinue && (
          <p role="status" className="text-sm text-muted-foreground">
            {ONBOARDING.nextBlocked[step]}
          </p>
        )}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link to={backPath(step)} className={buttonVariants({ variant: "ghost", className: "sm:mr-auto" })}>
            <ArrowLeft aria-hidden className="transition-transform group-hover/button:-translate-x-1 motion-reduce:transition-none" />
            {ONBOARDING.back}
          </Link>
          <Button variant="outline" disabled={busy} onClick={onSkip}>
            {ONBOARDING.skipStep}
          </Button>
          <Button disabled={!canContinue || busy} onClick={onContinue}>
            {continueLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}

export { StepFrame }
