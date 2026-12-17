import { Link } from "react-router"
import { buttonVariants } from "@/components/ui/button"
import { PageHeader } from "@/components/page-header"
import { ONBOARDING_STEPS, onboardingPath, PERSONAL_HOME } from "@/config/paths"
import { ONBOARDING, STEP_HELP, STEP_LABELS } from "@/features/onboarding/constants"

function OnboardingWelcomePage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <PageHeader title={ONBOARDING.welcomeTitle} subtitle={ONBOARDING.welcomeDescription} />
      <ol className="flex flex-col gap-3">
        {ONBOARDING_STEPS.map((step, index) => (
          <li key={step} className="flex gap-4 rounded-xl border bg-card p-4">
            <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full border text-sm tabular-nums">
              {index + 1}
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="font-medium">{STEP_LABELS[step]}</span>
              <span className="text-sm text-muted-foreground">{STEP_HELP[step]}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">{ONBOARDING.privacy}</p>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link to={PERSONAL_HOME} className={buttonVariants({ variant: "outline" })}>
          {ONBOARDING.skipAll}
        </Link>
        <Link to={onboardingPath("payment-methods")} className={buttonVariants()}>
          {ONBOARDING.start}
        </Link>
      </div>
    </div>
  )
}

export { OnboardingWelcomePage }
