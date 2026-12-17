import { Check } from "lucide-react"
import { Link } from "react-router"
import { cn } from "@/lib/utils"
import { ONBOARDING_STEPS, onboardingPath, type OnboardingStep } from "@/config/paths"
import { ONBOARDING, STEP_LABELS } from "@/features/onboarding/constants"

type StepState = "current" | "done" | "todo"

type StepListProps = {
  current: OnboardingStep | undefined
  done: ReadonlySet<OnboardingStep>
}

function stateOf(step: OnboardingStep, { current, done }: StepListProps): StepState {
  if (step === current) return "current"
  return done.has(step) ? "done" : "todo"
}

function StepList(props: StepListProps) {
  return (
    <nav aria-label={ONBOARDING.stepsLabel}>
      <ol className="flex flex-col gap-1">
        {ONBOARDING_STEPS.map((step, index) => {
          const state = stateOf(step, props)
          return (
            <li key={step}>
              <Link
                to={onboardingPath(step)}
                aria-current={state === "current" ? "step" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
                  state === "current" ? "bg-muted font-medium" : "text-muted-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums",
                    state === "done" && "border-primary bg-primary text-primary-foreground",
                    state === "current" && "border-foreground",
                  )}
                >
                  {state === "done" ? <Check className="size-3.5" /> : index + 1}
                </span>
                {STEP_LABELS[step]}
                {state === "done" && (
                  <>
                    {" "}
                    <span className="sr-only">{ONBOARDING.stepDone}</span>
                  </>
                )}
              </Link>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export { StepList }
