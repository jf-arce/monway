import { Link } from "react-router"
import { useFirstSteps } from "@/app/hooks/use-first-steps"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import { ONBOARDING_STEPS, onboardingPath, PERSONAL_HOME } from "@/config/paths"
import { ONBOARDING, STEP_LABELS } from "@/features/onboarding/constants"
import { Skeleton } from "@/components/ui/skeleton"

function OnboardingDonePage() {
  const { done, isPending, isError } = useFirstSteps()
  const pending = ONBOARDING_STEPS.filter((step) => !done.has(step))

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <PageHeader title={ONBOARDING.doneTitle} subtitle={pending.length > 0 ? ONBOARDING.donePending : ONBOARDING.doneAll} />
      {isError ? (
        <p role="alert">{ONBOARDING.loadFailed}</p>
      ) : isPending ? (
        <Skeleton className="h-48 rounded-xl" aria-busy />
      ) : (
        <ul className="flex flex-col gap-3">
          {ONBOARDING_STEPS.map((step) => {
            const isDone = done.has(step)
            return (
              <li key={step} className="flex min-h-11 items-center justify-between gap-4 rounded-xl border bg-card p-4">
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">{STEP_LABELS[step]}</span>
                  <span className="text-sm text-muted-foreground">{isDone ? ONBOARDING.stepLoaded : ONBOARDING.stepPending}</span>
                </span>
                <Link to={onboardingPath(step)} className={buttonVariants({ variant: "outline" })}>
                  {isDone ? ONBOARDING.edit : ONBOARDING.complete}{" "}
                  <span className="sr-only">{STEP_LABELS[step]}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <div className="flex sm:justify-end">
        <Link to={PERSONAL_HOME} className={buttonVariants({ className: "max-sm:w-full" })}>
          {ONBOARDING.goHome}
        </Link>
      </div>
    </div>
  )
}

export { OnboardingDonePage }
